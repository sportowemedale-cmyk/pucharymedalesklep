import sharp from 'sharp'
import fs from 'node:fs'

const names = Object.keys(JSON.parse(fs.readFileSync('photos.json', 'utf8')))
async function convert() {
  let name
  while ((name = names.pop())) {
    if (fs.existsSync('sts27/' + name)) continue
    await sharp('imgs/' + name + '.png')
      .resize(920, 920, {fit: 'inside', withoutEnlargement: true})
      .webp({quality: 82, effort: 4})
      .toFile('sts27/' + name)
  }
}
await Promise.all(Array.from({length: 4}, convert))
