// 构建时由 scripts/gen-whatsnew.mjs 从 CHANGELOG 生成，别直接改
export const WHATS_NEW: { version: string; date: string; zh: string; en: string }[] = [
 {
  "version": "0.39.0",
  "date": "2026-12-31",
  "zh": "### 新增\n- 多选连续图片（中间无非空文字、非列表图/环绕图）后，编辑器右键菜单支持「并排选中图片」（2～4 张）和「选中图片合成拼图」（5～40 张），保留题注与块 id，支持一步撤销\n\n### 改进\n- 未选中图片时，在编辑器右键菜单按笔记内容补充「统一本篇图片尺寸和对齐」「批量处理本篇图片（改名、转格式）」「转存网络图片到本地」入口（纯文字笔记不额外显示）\n\n### 修复\n- 修复从上方文字向下拖选并在图片上松手时松手事件被拦截、导致拖到视口底沿后持续自动滚屏连选下方图片的问题\n- 修复全篇无首尾文字的连续图片从空白处起拖时在文末误补换行的问题",
  "en": "### Added\n- When selecting multiple consecutive images (no non-blank text between them, excluding list/wrapped images), add \"Put selected images side by side\" (2–4 images) and \"Join selected images into a grid\" (5–40 images) to the editor right-click menu, preserving captions and block IDs with single-step undo\n\n### Improved\n- When nothing is selected, add note-level actions to the editor right-click menu based on note content: \"Make image sizes and alignment uniform in this note\", \"Batch process images in this note (rename, convert)\", and \"Download web images\" (plain text notes stay clean)\n\n### Fixed\n- Fix dragging down from text and releasing on an image intercepting mouseup and leaving selection auto-scrolling down through subsequent images near the bottom edge\n- Fix dragging from blank areas on consecutive images in a note with no leading or trailing text appending an extra trailing newline"
 },
 {
  "version": "0.38.0",
  "date": "2026-12-31",
  "zh": "### 新增\n- 拖拽缩放时自动吸附参考笔记中其他已显示图片的左右边缘、中线及 `0.5×`、`1×`、`2×` 宽度，参考线向参考图延伸，尺寸角标同步提示「对齐边缘 / 对齐中线 / 等宽 / 0.5× / 2×」\n\n### 改进\n- 放宽页宽比例吸附范围（单边 `±12px`、居中总宽上限 `±24px`），并加粗参考线、提高不透明度及延伸长度，同时保留按住 `Alt` / `Option` 临时跳过吸附\n- 在单图右键菜单补充「统一本篇图片尺寸和对齐」入口\n\n### 修复\n- 修复多选图片后在图片或图片行空白处点右键变回单选的问题，放行原生编辑器菜单以正常使用「统一选中图片的尺寸和对齐」\n- 修复连续无空行图片上下拖选时选区级联跳动/全选，以及从图片右侧空白往左下方拖漏选起点图的问题",
  "en": "### Added\n- Automatically snap while resizing to the left/right edges, centerlines, and `0.5×`, `1×`, and `2×` widths of other visible images in the note, extending the guide line toward the reference image and showing the match (`Align edge`, `Align center`, `Same width`, `0.5×`, `2×`) in the size badge\n\n### Improved\n- Widen the content-width percentage snap threshold (`±12px` per side, up to `±24px` total width when centered) and make snap guide lines thicker, more visible, and longer, while keeping `Alt`/`Option` to temporarily bypass snapping\n- Add \"Make image sizes and alignment uniform in this note\" to the single-image right-click menu\n\n### Fixed\n- Fix right-clicking an image or blank space on an image line collapsing a multi-image selection back to a single image, allowing the native editor menu to open so \"Make selected images uniform in size and alignment\" works properly\n- Fix cascading selection jumps or accidental select-all when dragging vertically across consecutive images with no blank lines between them, as well as missing the starting image when dragging down-left from the blank area to its right"
 },
 {
  "version": "0.37.0",
  "date": "2026-12-30",
  "zh": "### 新增\n- 拖拽缩放图片及并排/拼图整组时新增页宽 25%、50%、75%、100% 轻量边缘吸附与虚线参考线，吸附时尺寸角标同步显示当前比例，按住 `Alt` / `Option` 可临时跳过吸附微调\n\n### 改进\n- 选中图片后的左右缩放手柄触发热区扩展至整条左/右边缘（避开四个角），外观仍保持居中短条，大幅提升大图缩放手感",
  "en": "### Added\n- Add subtle snap guides at 25%, 50%, 75%, and 100% of content width when resizing single images or side-by-side/collage groups, show the snapped percentage in the size badge, and hold `Alt`/`Option` to temporarily bypass snapping\n\n### Improved\n- Expand the left/right resize handle hit area along the full side edges of selected images (avoiding the four corners) while keeping the centered compact visual bar"
 },
 {
  "version": "0.36.0",
  "date": "2026-12-29",
  "zh": "### 新增\n- 实时预览中选中图片或拖动缩放时，显示当前的宽高尺寸角标（如 `420 × 280`）：支持单图拖左右边和四角、`⌘/Ctrl + 滚轮` 缩放、并排/拼图选中单格与拖列缝，以及拖动并排/拼图整组四角时实时显示整组宽高；角标不响应点击、不挡手柄和工具条，小图时会自动移到图外并避让翻到下方的工具条。\n\n### 修复\n- 修复在包含大量文字环绕图片的长笔记中，实时预览下编辑和滚动卡顿的问题。",
  "en": "### Added\n- Show live display dimensions (`width × height`) in a subtle, non-blocking corner badge when selecting an image or dragging to resize it in Live Preview (including single-image edges/corners, `⌘/Ctrl` + scroll wheel, side-by-side column dividers, and whole-group corners for rows and grids). On small images, the badge moves outside the image and clears the toolbar when it flips below.\n\n### Fixed\n- Fixed lag when editing or scrolling in Live Preview on long notes with many wrapped images."
 },
 {
  "version": "0.35.0",
  "date": "2026-12-25",
  "zh": "### 新增\n- 图片库支持上传和粘贴图片（#23）：在图片库工具栏点「上传图片」选择一张或多张本机图片，或直接在图片库里粘贴图片，就能把图片直接存进库里而不用先插入笔记。保存时会按当前的文件名模板命名（没有对应笔记时会自动去掉空的 `{笔记名}` 和多余分隔符；模板含 `{输入}` 时会弹框询问）并按设置转换格式、压缩和缩小；当前筛选了具体文件夹时优先存到该文件夹，否则按保存位置模板或 Obsidian 附件位置保存。保存后新图会立即显示并选中，筛「未引用」时也能直接看到；在「其他附件」视图里粘贴图片会自动切回「图片」。即使关掉了笔记里的「粘贴、拖入图片时按模板命名」，图片库里的上传和粘贴依然可用；聚焦搜索框或看大图时粘贴不会被拦截。\n\n### 修复\n- 修复在 Obsidian 1.16 及以上版本中，当 Excalidraw 晚于本插件加载或重新启用时，实时预览选中图片无法调用 Excalidraw 的「标注图片」「裁剪图片」命令，以及在源码模式调用后图片排版注释残留的问题。",
  "en": "### Added\n- Upload and paste images directly in the image library (#23): click \"Upload images\" in the library toolbar to pick one or more local images, or paste images directly into the library to save them into your vault without inserting them into a note. Saved images follow your current file name template (empty `{note}` placeholders and extra separators are removed automatically; if the template uses `{prompt}`, you are asked once) as well as your format conversion, compression, and resize settings. When a specific folder is selected in the library filter, images are saved to that folder first; otherwise they follow your save location template or Obsidian's attachment folder setting. Newly added images appear and are selected right away (including under the \"Unused\" filter), and pasting images while viewing \"Other attachments\" switches back to \"Images\" automatically. Uploading and pasting in the library still work even when \"Name pasted and dropped images with a template\" is turned off, and pasting is left alone while typing in the search box or viewing an image full screen.\n\n### Fixed\n- Fixed an issue on Obsidian 1.16+ where, when Excalidraw loaded or was re-enabled after gogoga Image, Excalidraw's \"Annotate image\" and \"Crop image\" commands were unavailable for a selected image in Live Preview, and the layout comment remained in the note after running them in Source mode."
 },
 {
  "version": "0.34.1",
  "date": "2026-12-24",
  "zh": "### 修复\n- 修复在 Obsidian 1.16 及以上版本中看大图时，按钮可能被官方界面遮挡的问题（#22）：手机端开启原生界面时自动隐藏顶部和底部原生栏，Windows/Linux 下关闭和旋转按钮会自动避开标题栏与窗口控制按钮，并修正标题栏偏移下的缩放定位。",
  "en": "### Fixed\n- Fixed an issue where image viewer buttons could be covered by Obsidian 1.16+ UI (#22): native top and bottom bars now hide automatically on mobile when native interface is enabled, close and rotate buttons clear the titlebar and window controls on Windows and Linux, and zoom/double-click positioning stays aligned when offset below the titlebar."
 },
 {
  "version": "0.34.0",
  "date": "2026-12-22",
  "zh": "### 新增\n- 图片库支持「清理时忽略」：在详情区或右键菜单可以把未引用的图片或其他附件设为忽略（支持单选和多选）。筛「未引用」时会自动跳过已忽略的文件，顶部一键清理和全选也不会删到它们；横幅里会显示已忽略的数量，筛选下拉里也会出现「已忽略」，随时可以查看并取消忽略。文件改名、移文件夹或删除时忽略记录会自动跟着更新。",
  "en": "### Added\n- In the image library, select one or more unused images or other attachments and choose “Ignore during cleanup” in the details pane or right-click menu. The “Unused” filter skips these files, so neither Select All nor the cleanup button at the top will include them. The banner shows how many files were skipped. Choose “Ignored” in the filter menu to review them and use “Stop ignoring” to include them in cleanup again. The ignore list updates automatically when you rename, move, or delete files."
 },
 {
  "version": "0.33.2",
  "date": "2026-12-21",
  "zh": "### 修复\n- 实时预览里开启图片文字环绕后，可以正常点击图下正文放置光标，也可以拖动鼠标跨行选择文字。",
  "en": "### Fixed\n- In Live Preview, you can now click to place the cursor in text below a wrapped image and drag to select it across lines."
 },
 {
  "version": "0.33.1",
  "date": "2026-12-19",
  "zh": "### 改进\n- 调大了图片标注的文字字号上限。仍有三档可选，小图的最大档从 28 像素增到 40 像素，约增大 43%。",
  "en": "### Improved\n- Text annotations now have a larger maximum font size. On small images, the largest of the three sizes is about 43% larger, going from 28 px to 40 px."
 },
 {
  "version": "0.33.0",
  "date": "2026-12-18",
  "zh": "### 新增\n- 题注模板（#17）：设置里填上「题注模板」，粘贴、拖入图片时自动写上题注，比如 `{日期:YYYY-MM-DD HH:mm} {输入}`。变量和文件名模板一样，冒号、斜杠原样保留；`{序号}` 和文件名里的一致，文件名没有 `{序号}` 时是这次粘贴的第几张；两个模板都有 `{输入}` 时只弹一次框。几张并排时每张各写各的；跟在列表符号「- 」后面的图片、表格里的图片不写题注；「把替代文字当题注」开着时，单张图的题注写进替代文字。默认留空，不写题注。\n\n### 改进\n- 图片库记住上次的筛选条件（#19）：图片 / 其他附件、文件夹、排序、分组，关掉再开、重启 Obsidian 都照旧。「清理未引用的图片」照样筛未引用，类型和文件夹沿用记住的。搜索文字、「本篇笔记」范围、全部 / 未引用 / 已引用不记；记住的文件夹没了就回到全部文件夹。\n- 调整原图尺寸时，如果缩到比笔记里写的显示宽度还小，会去掉链接里的宽度，按新尺寸显示，不再被放大发糊（#18）。\n\n### 修复\n- 转格式时图片偶尔读不出来、或者转换出错：以前粘贴、拖入的图会直接存不下来，「插入附件」的图会悄悄留成原来的格式。现在都会存下原图，并提示「没转成格式（读取或转换时出错），留了原图」；关掉「压缩后提示省了多少」也照样提示。\n- 在引用、callout 里粘贴、拖入图片，或者用「从图片库插入图片」时，图片不再掉到引用外面：新加的每一行都带上和当前行一样的「> 」，两层引用、引用里的列表也一样。光标在只有「> 」的空行上时，图片直接放在这一行；在 callout 标题上时，标题留着不动，图片放到下一行。\n- 引用里、列表里的代码块中粘贴图片，代码块不再从那里断开。",
  "en": "### Added\n- Caption template (#17): fill in **Caption template** in settings and pasted or dropped images get a caption automatically, e.g. `{date:YYYY-MM-DD HH:mm} {prompt}`. It takes the same variables as the file name template, and colons and slashes stay as they are. `{seq}` is the number in the file name, or the image's position in this paste if the file name has no `{seq}`. With `{prompt}` in both templates you're asked once. Images side by side each get their own caption; images right after a list marker (`- `) and images in tables get none. With **Use alt text as caption** on, a single image's caption goes into its alt text. Empty by default: no caption.\n\n### Improved\n- The image library remembers your last choices (#19): images / other attachments, folder, sort and grouping are restored when you open it again, also after restarting Obsidian. \"Clean up unused images\" still shows unused files, now within the remembered type and folder. The search text, the \"This note\" scope and All / Unused / Used aren't remembered; if the remembered folder no longer exists, it goes back to all folders.\n- Resizing an original below the width set in its link now removes that width, so the image shows at its new size instead of being blown up and blurry (#18).\n\n### Fixed\n- When an image occasionally can't be read or encoded during format conversion, pasted and dropped images were not saved at all, and images from \"Insert attachment\" silently stayed in their original format. Now the original is always saved, with a notice that it couldn't be converted and the original was kept. The notice shows even when \"Show how much was saved\" is turned off.\n- Images you paste, drop or insert from the image library inside a quote or callout no longer fall out of it: every new line gets the same `> ` prefix as the current line, including in nested quotes and in lists inside quotes. On an empty `> ` line the image goes on that line; on a callout's title line the title stays whole and the image goes on the next line.\n- Pasting an image into a code block inside a quote or a list no longer splits the code block."
 }
];
