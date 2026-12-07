---
title: Change the image
description: Show the Loader or the old image during the load of a new image.
sidebar:
  order: 3
---

When `src` changes, `Img` shows the **Loader** until the new image loads. This is also true in a transition.

```tsx
<button onClick={() => setPhoto(next)}>Next photo</button>
<Img src={photo} alt='' loader={<span>Loading…</span>} />
```

## Keep the old image on the screen

To keep the old image on the screen during the load, use the old image as the Loader.

```tsx
function Gallery({next}: {next: string}) {
  const [photo, setPhoto] = useState(first)
  const [oldPhoto, setOldPhoto] = useState(first)

  function showNext(): void {
    setOldPhoto(photo)
    setPhoto(next)
  }

  return (
    <>
      <button onClick={showNext}>Next photo</button>
      <Img src={photo} alt='' loader={<img src={oldPhoto} alt='' />} />
    </>
  )
}
```

Give the same props to the two elements. Then the old image and the new image have the same size and position.

Refer to the "Keep Old Image" story in the [test cases](/cases/).
