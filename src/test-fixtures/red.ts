// A red square, 10 by 10 pixels. A data URL is text, so Git does not keep a
// binary file for it.
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="red"/></svg>'

const red = `data:image/svg+xml,${encodeURIComponent(svg)}`

export default red
