ALTER TABLE HOCSINH
  DROP CHECK ck_hocsinh_nghi,
  ADD COLUMN GhiChuNghi VARCHAR(200) NULL,
  ADD COLUMN NgayTotNghiep DATE NULL,
  ADD CONSTRAINT ck_hocsinh_nghi CHECK ((NgayNghi IS NULL AND LyDoNghi IS NULL AND GhiChuNghi IS NULL)
    OR (NgayNghi IS NOT NULL AND LyDoNghi IS NOT NULL AND LyDoNghi IN ('Nghỉ học', 'Chuyển trường', 'Buộc thôi học'))),
  ADD CONSTRAINT ck_hocsinh_totnghiep CHECK (NgayTotNghiep IS NULL OR NgayNghi IS NULL);
ALTER TABLE HOCKY
  ADD COLUMN NgayChot DATE NULL,
  ADD CONSTRAINT ck_hocky_ngaychot CHECK (DaChot = 1 OR NgayChot IS NULL);
