# react-image

react-image is a React component and a hook that replace `<img>`. The library loads a list of image **Sources** in order, one at a time. `Img` shows a **Loader** during the load. `Img` shows an **Unloader** when no **Source** loads.

## Language

**Source**:
One URL, or one function that gives a URL. A function **Source** loads when it gives a URL that `<img>` can show. It fails when its promise rejects, when it does not give a URL, or when `<img>` cannot show its URL.
_Avoid_: src (except as the prop name), url, imgPromise, loader function

**Source list**:
The **Sources** in their order. The library loads them one at a time, in this order. The first **Source** that loads is the result.
_Avoid_: srcList (except as the option name), fallbacks, candidates

**Loader**:
The element that `Img` shows during the load of the **Source list**.
_Avoid_: placeholder, spinner, fallback

**Unloader**:
The element that `Img` shows when no **Source** in the **Source list** loads.
_Avoid_: error image, broken image, fallback

**Load failure**:
The result when no **Source** in the **Source list** loads. A **Load failure** is a normal result. It is not a bug.
_Avoid_: error (alone), crash

**Image group**:
A set of images that the page shows at the same time, after each image loads or fails. The set has one **Loader**. Each image in the set has one **Unloader**. The page shows the **Unloader** of an image only when that image has a **Load failure**.
_Avoid_: image list, gallery
