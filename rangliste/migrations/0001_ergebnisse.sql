CREATE TABLE results (
  group_code TEXT NOT NULL,
  language TEXT NOT NULL,
  week TEXT NOT NULL,
  device TEXT NOT NULL,
  level INTEGER NOT NULL,
  name TEXT NOT NULL,
  pairs INTEGER NOT NULL,
  PRIMARY KEY (group_code, language, week, device, level)
) WITHOUT ROWID;

CREATE INDEX results_device ON results (device);
CREATE INDEX results_week ON results (week);
