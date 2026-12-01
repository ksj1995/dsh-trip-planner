# Third-party notices

This package redistributes parts of the projects below. Their licenses apply to
those parts.

---

## @arco-design/web-react

- Project: https://github.com/arco-design/arco-design
- Version bundled: 2.66.19
- License: MIT

The published `client.js` is a browser bundle that embeds the Arco Design
React runtime and Arco Design's compiled stylesheet. It is bundled against the
**host-provided** `react` / `react-dom` (both are left external and resolved
from DeepSeek Harness at runtime), so no copy of React is redistributed.

```
MIT License

Copyright (c) 2021-present Arco Design

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The Arco stylesheet is filtered before bundling: only `.arco-*` component
rules and the design-token custom properties are kept, so the bundle does not
ship Arco's global element resets and cannot restyle the host application.

---

## Planning specification

`skills/travel-planner.md` embeds a travel-planning specification
("规划步骤规范" and "输出格式规范") authored by the plugin's user and
reproduced here with permission. It contains no third-party code.
