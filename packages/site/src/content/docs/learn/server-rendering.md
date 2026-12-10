---
title: Server rendering
description: What Img and useImage render on the server, and how they work with React Server Components.
sidebar:
  order: 9
---

A server has no `Image` object and cannot decode images, so React Image never loads an image on the server. The server renders the loading state, and the browser loads the image after hydration.

## Img on the server

[`Img`](/reference/img/#Img) renders its [Loader](/learn/img/#the-loader) on the server and in the first browser render, so the server HTML matches the hydrated tree.

A Loader that is an `<img>` element with the first Source puts the image in the server HTML, and the Guide [Put the image in the server HTML](/guides/put-the-image-in-the-server-html/) shows how.

## useImage on the server

On the server, [`useImage`](/reference/use-image/#useImage) throws an error with the message `react-image: images load only in the browser`. React then sends the fallback of the nearest Suspense boundary and renders that part again in the browser. In development, React logs this error once as a recoverable error.

## React Server Components

The package starts with the `'use client'` directive, so a Server Component can render [`Img`](/reference/img/#Img), and React renders it as a Client Component.

A [function Source](/learn/function-sources/) cannot pass from a Server Component to a Client Component, because React cannot serialize a function. The function is defined in a Client Component file.
