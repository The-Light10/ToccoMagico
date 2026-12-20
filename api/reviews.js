'use strict';

// Recensioni Google del salone, lette dalla Places API (New).
// Variabili d'ambiente su Vercel:
//   GOOGLE_PLACES_API_KEY  (obbligatoria) chiave con la "Places API (New)" abilitata
//   GOOGLE_PLACE_ID        (consigliata)  ID del luogo; se manca viene cercato per nome e indirizzo
// La risposta resta in cache sulla CDN di Vercel per 6 ore, così Google viene interrogato poche volte al giorno.

const LANGUAGES = ['it', 'de', 'fr', 'en'];
const SEARCH_QUERY = 'Tocco Magico Coiffure, Via Camminata 6, 6500 Bellinzona';
const CACHE_OK = 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400';
const CACHE_ERROR = 'public, max-age=0, s-maxage=300';

let cachedPlaceId = null;

async function findPlaceId(key) {
  if (process.env.GOOGLE_PLACE_ID) return process.env.GOOGLE_PLACE_ID;
  if (cachedPlaceId) return cachedPlaceId;
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: SEARCH_QUERY, maxResultCount: 1 })
  });
  if (!response.ok) throw new Error('searchText ' + response.status);
  const data = await response.json();
  const id = data.places && data.places[0] && data.places[0].id;
  if (!id) throw new Error('place not found');
  cachedPlaceId = id;
  return id;
}

function cleanReview(review) {
  const author = review.authorAttribution || {};
  const text = (review.text && review.text.text) || (review.originalText && review.originalText.text) || '';
  return {
    rating: Number(review.rating) || 0,
    text: text.slice(0, 1200),
    time: review.relativePublishTimeDescription || '',
    publishTime: review.publishTime || '',
    author: author.displayName || 'Google',
    authorUrl: /^https:\/\/(www\.)?google\.[a-z.]+\//.test(author.uri || '') ? author.uri : ''
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    res.setHeader('Cache-Control', CACHE_ERROR);
    res.statusCode = 503;
    return res.end(JSON.stringify({ error: 'not_configured' }));
  }
  const lang = LANGUAGES.includes(req.query && req.query.lang) ? req.query.lang : 'it';
  try {
    const placeId = await findPlaceId(key);
    const response = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(placeId) + '?languageCode=' + lang, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri' }
    });
    if (!response.ok) throw new Error('place details ' + response.status);
    const place = await response.json();
    const reviews = (place.reviews || []).map(cleanReview).filter(r => r.text);
    res.setHeader('Cache-Control', CACHE_OK);
    res.statusCode = 200;
    return res.end(JSON.stringify({
      rating: place.rating || null,
      count: place.userRatingCount || 0,
      mapsUrl: place.googleMapsUri || '',
      reviews: reviews,
      updated: new Date().toISOString()
    }));
  } catch (error) {
    console.error('reviews:', error.message);
    res.setHeader('Cache-Control', CACHE_ERROR);
    res.statusCode = 502;
    return res.end(JSON.stringify({ error: 'upstream' }));
  }
};
