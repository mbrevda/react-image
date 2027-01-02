---
title: Keep the old image on screen while the next one loads
description: Show the previous image in place of the Loader when Img gets a new Source list.
seo:
  title: Keep the previous image while the next one loads in React
---

This Guide ends with a gallery that shows the previous photo as the Loader, so a photo stays on screen until the next one has loaded.

It builds on [the Loader](/learn/img#the-loader) and [what happens when `src` changes](/learn/img#changing-src).

## Steps

1. Keep the index of the previous photo in state, next to the current one, and update both when the photo changes.
2. Pass an `<img>` element of the previous photo as the `loader` of [`Img`](/reference/img#Img), with the same props, so both elements have the same size and position.

## Result

```tsx collapse={1-2} mark={6,10,20}
import {useState} from 'react'
import {Img} from 'react-image'

export function Gallery({photos}: {photos: string[]}) {
  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState(0)
  const props = {alt: '', className: 'photo', height: 600, width: 800}

  function showNext(): void {
    setPrevious(index)
    setIndex((index + 1) % photos.length)
  }

  return (
    <>
      <button onClick={showNext}>Next photo</button>
      <Img
        {...props}
        src={photos[index] ?? ''}
        loader={<img {...props} src={photos[previous]} />}
      />
    </>
  )
}
```

The "Keep Old Image" story in the [test cases](/cases/) runs this gallery in a browser.
