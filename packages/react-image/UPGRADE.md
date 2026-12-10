## 5.0.0

The changes from version 4 and the code for each one are in the Guide [Upgrade from version 4](https://github.com/mbrevda/react-image/blob/master/packages/site/src/content/docs/guides/upgrade-from-version-4.md). Version 5 needs React 19 or later.

## 4.0.0

All exports are named exports, so the default import changes:

```diff
- import Img from 'react-image'
+ import {Img} from 'react-image'
```

## 3.0.0

Version 3 uses hooks and needs React 16.8 or later.

## 1.0.0

Three features of the original `react-image` package were removed: `srcSet`, the `onLoad` and `onError` callbacks, and the `lazy` prop. A use case for one of them can be discussed in an issue or proposed in a pull request.
