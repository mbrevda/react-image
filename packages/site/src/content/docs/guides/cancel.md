---
title: Downloads that stop
description: When react-image cancels a download that no component uses.
sidebar:
  order: 6
---

When an `Img` unmounts during its load, or when its `src` changes, the library can stop the download. For example, the user scrolls fast through a long list.

## When a download stops

1. The last mounted `Img` that uses the load unmounts, or it changes to a different load.
2. The library waits approximately 500 ms.
3. If no `Img` with the same Source list and the same options mounts in this time, the download stops.

When the download stops:

- The browser stops the image request.
- The `signal` of the function Source that runs aborts.
- The library removes the load from the cache. A later `Img` starts a new load.

A stopped download is not a Load failure.

## When a download does not stop

- A completed load never stops.
- A load that `useImage` reads never stops. A suspended component cannot tell the library that it does not use the load.
- A load that starts in a transition does not stop if React discards that render. For example, `src` changes two times fast in `startTransition`. React does not tell the library about the discarded render.
- After approximately 3 stops for one Source list and its options, the library does not stop that download again. This prevents a loop that downloads the same image many times.
