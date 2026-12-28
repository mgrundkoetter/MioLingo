import app from '#sprache/app.json'
import { AutoProcessor, AutoTokenizer, env, Tensor, WhisperForConditionalGeneration, type ProgressInfo } from '@huggingface/transformers'
import wasmModule from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { spokenWords, type SpokenWord } from '../core/pronunciation'

export type Request = { id: number; type: 'load' } | { id: number; type: 'score'; audio: Float32Array; text: string }
export type Response = { id: number; progress: number } | { id: number; words: SpokenWord[] } | { id: number; error: string }

const MODEL = 'onnx-community/whisper-base'
const PROMPT = ['<|startoftranscript|>', `<|${app.code}|>`, '<|transcribe|>', '<|notimestamps|>']

env.allowLocalModels = false
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(wasmModule, self.location.href).href, wasm: new URL(wasm, self.location.href).href }

const post = (response: Response) => self.postMessage(response)

async function loadModel(onProgress: (percent: number) => void) {
  const progress_callback = (info: ProgressInfo) => {
    if (info.status === 'progress_total') onProgress(info.progress)
  }
  const [processor, tokenizer, model] = await Promise.all([
    AutoProcessor.from_pretrained(MODEL),
    AutoTokenizer.from_pretrained(MODEL),
    WhisperForConditionalGeneration.from_pretrained(MODEL, { dtype: 'q8', device: 'wasm', progress_callback }),
  ])
  return { processor, tokenizer, model }
}

let loading: ReturnType<typeof loadModel> | undefined

function load(id: number) {
  loading ??= loadModel((progress) => post({ id, progress })).catch((error: unknown) => {
    loading = undefined
    throw error
  })
  return loading
}

/** Gibt den Zielsatz vor und fragt bei jedem Wort, wie gut es zur Aufnahme passt. */
async function score(id: number, audio: Float32Array, text: string): Promise<SpokenWord[]> {
  const { processor, tokenizer, model } = await load(id)
  const encode = (part: string) => tokenizer.encode(part, { add_special_tokens: false })
  const prompt = PROMPT.flatMap(encode)
  const words = spokenWords(text)
  const tokens = words.map((word) => encode(` ${word}`))

  const ids = [...prompt, ...tokens.flat()]
  const { input_features } = await processor(audio)
  const decoder_input_ids = new Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length])
  const { logits } = (await model({ input_features, decoder_input_ids })) as { logits: Tensor }
  const size = logits.dims[2]!
  const data = logits.data as Float32Array

  let position = prompt.length - 1
  return words.map((word, i) => {
    const scores = tokens[i]!.map((token) => {
      const row = data.subarray(position * size, ++position * size)
      return row[token]! - row.reduce((a, b) => Math.max(a, b))
    })
    return { word, score: Math.min(...scores) }
  })
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    if (data.type === 'load') await load(data.id)
    post({ id: data.id, words: data.type === 'score' ? await score(data.id, data.audio, data.text) : [] })
  } catch (error) {
    post({ id: data.id, error: String(error) })
  }
}
