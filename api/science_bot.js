
const fetch = require('node-fetch');
const { TwitterApi } = require('twitter-api-v2');

const {
  TW_API_KEY,
  TW_API_SECRET,
  TW_ACCESS_TOKEN,
  TW_ACCESS_SECRET,
  UNSPLASH_KEY,
  OPENAI_API_KEY,
  NASA_API_KEY
} = process.env;

const facts = [
  "A teaspoon of neutron star weighs 110 million tons 🌑",
  "Octopuses have three hearts and blue blood 🐙",
  "Your body replaces ~330 billion cells every day",
  "More trees on Earth (3 trillion) than stars in the Milky Way (100–400 billion) 🌳",
  "Quantum entanglement: particles linked faster than light ⚛"
];

const twitterClient = new TwitterApi({
  appKey: TW_API_KEY,
  appSecret: TW_API_SECRET,
  accessToken: TW_ACCESS_TOKEN,
  accessSecret: TW_ACCESS_SECRET,
});

async function nasaApod() {
  try {
    const key = NASA_API_KEY || 'DEMO_KEY';
    const r = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${key}`);
    const j = await r.json();
    if (j.media_type === 'image') return { url: j.url, title: j.title };
  } catch {}
  return null;
}

async function unsplashImage() {
  if (!UNSPLASH_KEY) return null;
  try {
    const r = await fetch(`https://api.unsplash.com/photos/random?query=science&client_id=${UNSPLASH_KEY}`);
    const j = await r.json();
    return { url: j.urls.regular, title: j.alt_description || 'Science Image' };
  } catch {}
  return null;
}

async function uploadMedia(url) {
  const img = await fetch(url);
  const buf = Buffer.from(await img.arrayBuffer());
  const mime = img.headers.get("content-type");
  const mediaId = await twitterClient.v1.uploadMedia(buf, { mimeType: mime });
  return mediaId;
}

async function runBot() {
  let source = await nasaApod() || await unsplashImage();
  let caption = "";

  if (source && source.url) {
    caption = `${source.title}\n\n#Science #Daily`;
  } else {
    caption = `Daily Science Fact:\n${facts[Math.floor(Math.random() * facts.length)]}\n\n#Science`;
  }

  try {
    if (source && source.url) {
      const mediaId = await uploadMedia(source.url);
      await twitterClient.v1.tweet(caption, { media_ids: [mediaId] });
      return "[OK] Image tweet posted.";
    } else {
      await twitterClient.v1.tweet(caption);
      return "[OK] Text tweet posted.";
    }
 } catch (err) {
  console.error("TWITTER ERROR:", err);
  return "[ERROR] " + (err.message || JSON.stringify(err));
}
}

if (require.main === module) {
  (async () => console.log(await runBot()))();
}

module.exports = runBot;
