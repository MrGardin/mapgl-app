// src/scripts/filterData.js
const fs = require('fs');
const path = require('path');

// Теперь скрипт лежит в src/scripts/, поэтому пути проще
const INPUT_FILE = path.join(__dirname, '..', 'data', 'nizhegorodskaia-oblast.json');
const OUTPUT_FILE = path.join(__dirname, '..', 'data', 'data.json');

const MAX_FEATURES = 1000;
const TARGET_CITY = 'Нижний Новгород';

console.log('📂 Читаю файл:', INPUT_FILE);

const raw = fs.readFileSync(INPUT_FILE, 'utf-8');
const geojson = JSON.parse(raw);

console.log('📊 Всего записей в исходном файле:', geojson.features.length);

// Фильтруем только Нижний Новгород по полю address
let filtered = geojson.features.filter((f) => {
  const address = f.properties?.address || '';
  return address.includes(TARGET_CITY);
});

console.log(`🏙️  ДТП в "${TARGET_CITY}":`, filtered.length);

if (filtered.length > MAX_FEATURES) {
  filtered = filtered.sort(() => Math.random() - 0.5).slice(0, MAX_FEATURES);
  console.log(`✂️  Сократил до ${MAX_FEATURES} записей (случайная выборка)`);
}

const result = {
  type: 'FeatureCollection',
  features: filtered,
};

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(result));

const sizeKB = (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(1);
console.log(`✅ Готово! Файл сохранён: ${OUTPUT_FILE}`);
console.log(`📦 Размер: ${sizeKB} KB`);
console.log(`📍 Записей: ${result.features.length}`);