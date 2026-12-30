CREATE TABLE weeks (
  group_code TEXT NOT NULL,
  week TEXT NOT NULL,
  device TEXT NOT NULL,
  name TEXT NOT NULL,
  days INTEGER NOT NULL,
  words INTEGER NOT NULL,
  streak INTEGER NOT NULL,
  PRIMARY KEY (group_code, week, device)
) WITHOUT ROWID;

CREATE INDEX weeks_device ON weeks (device);
CREATE INDEX weeks_week ON weeks (week);
