export const brand = {
  schoolName: 'Trường THPT Tứ Sắc',
  schoolFullName: 'Trường Trung học phổ thông Tứ Sắc',
  schoolType: 'Trường THPT',
  schoolShortName: 'Tứ Sắc',
  productPrefix: 'TS',
  productSuffix: 'SIS',
  vietnameseName: 'Hệ thống thông tin học sinh',
  englishName: 'Student Information System',
  description: 'Nền tảng quản lý thông tin học sinh, lớp học và kết quả học tập toàn diện.',
  emblem: { path: 'branding/ts-school-emblem.png', width: 1254, height: 1254 },
  aerial: { path: 'images/campus-hero.jpg', width: 2000, height: 1332 },
  clocktower: { path: 'images/ts-campus-clocktower.webp', width: 1024, height: 1536 },
}

export const productName = `${brand.productPrefix} ${brand.productSuffix}`
export const productTitle = `${productName} — ${brand.vietnameseName}`
export const brandAsset = asset => `${import.meta.env.BASE_URL}assets/${asset.path}`
