---
title: Aborting downloads
description: When React Image stops a download that no component needs anymore.
sidebar:
  order: 7
---

When a component unmounts before its image has downloaded, the download is aborted and nothing is kept in the cache. For example, when a user scrolls quickly through a long list of images, each [`Img`](/reference/img/#Img) mounts and unmounts a moment later. Without the abort, each image would keep downloading in the background and, once the browser reaches its [limit of connections to one origin](https://developer.mozilla.org/en-US/docs/Glossary/Domain_sharding), block the downloads of the images on the screen.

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
