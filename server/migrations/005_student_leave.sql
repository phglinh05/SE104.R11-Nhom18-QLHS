ALTER TABLE HOCSINH
  ADD COLUMN NgayNghi DATE NULL,
  ADD COLUMN LyDoNghi VARCHAR(20) NULL,
  ADD CONSTRAINT ck_hocsinh_nghi CHECK ((NgayNghi IS NULL AND LyDoNghi IS NULL)
    OR (NgayNghi IS NOT NULL AND LyDoNghi IS NOT NULL AND LyDoNghi IN ('Nghỉ học', 'Chuyển trường')));
