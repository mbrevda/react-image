---
title: Aborting Downloads
description: When React Image stops a download that no component needs anymore.
sidebar:
  order: 8
---

When a component is unmounted before image download is complete, the download is aborted and the requests are not persisted to the cache. For example, if user scrolls quickly through a long list of images, an [`Img`](/reference/img/#Img) is mounted and unmounted immediately after. The image would continue to download in the background needlessly, blocking further downloads if the [same origin limit](https://developer.mozilla.org/en-US/docs/Glossary/Domain_sharding) is hit.

## Stopped downloads

The library stops a pending download 500 ms after the last [`Img`](/reference/img/#Img) unmounts or gets a new `src`.

When a download stops:

- the browser stops the image request;
- the `signal` of a running [function Source](/learn/function-sources/) aborts;
- the load leaves the cache, and the next component that needs it starts a new load.

A stopped download is not a [Load failure](/learn/sources/#load-failures), so no Unloader shows for it.

<details>
<summary>Downloads that never stop</summary>

- A load that is complete.
- A load that [`useImage`](/reference/use-image/#useImage) has read. A suspended component runs no cleanup, so the hook cannot release a load, and the library keeps it.
- A load that a discarded render started, such as a new `src` in a transition that a later update replaced. React does not report the discarded render, so the load has no owner and runs to the end.
- A load that has already stopped three times. After the third stop, the library lets it finish, so a loop of mounts and unmounts cannot download the same image again and again.

</details>
