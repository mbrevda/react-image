// The photos are in dev/public/images, so each URL is short and stable, and
// the service worker can delay or fail it.
const photoA = `${import.meta.env.BASE_URL}images/photo-a.svg`
const photoB = `${import.meta.env.BASE_URL}images/photo-b.svg`

export {photoA, photoB}
