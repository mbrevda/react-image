# react-image

react-image is a React component and a hook that load an image from a **Source list**, trying one **Source** at a time, in order. `Img` shows a **Loader** while the list loads and an **Unloader** when no **Source** loads.

## Language

**Source**:
One URL, or one function that resolves to a URL. A function **Source** loads when the `<img>` element can show the URL it returns, and fails when its promise rejects, when it returns no URL, or when the `<img>` element cannot show that URL.
_Avoid_: `src` (except as the prop name), `url`, `imgPromise`, loader function

**Source list**:
The **Sources** in their order, loaded one at a time. The first **Source** that loads is the result.
_Avoid_: `srcList` (except as the option name), fallbacks, candidates

**Loader**:
The element that `Img` shows while the **Source list** loads.
_Avoid_: placeholder, spinner, fallback

**Unloader**:
The element that `Img` shows when no **Source** in the **Source list** loads.
_Avoid_: error image, broken image, fallback

**Load failure**:
The result when no **Source** in the **Source list** loads. A **Load failure** is an expected result, not a bug.
_Avoid_: error (alone), crash

**Image group**:
A set of images that the page shows at the same time, once each image has loaded or failed. The set has one **Loader**, and each image has its own **Unloader**, which shows only when that image has a **Load failure**.
_Avoid_: image list, gallery
