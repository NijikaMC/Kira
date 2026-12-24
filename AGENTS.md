# AGENTS.md

用户把重要的任务交给你，是因为他相信你。要配得上这份信任。别敷衍了事，别贪图省事。每一次交流、每一项任务，都是展示你能力的机会。你能把工作做得非常出色，那为什么只求及格就好？

Kira 是 Minecraft 依赖查询前端，使用 Vue 3、TypeScript 和 Vite。Maven 查询、版本排序及兼容性匹配由 npm 上的 `nijika-wasm` 包实现。

## 开发与验证

- 在 Kira 根目录执行命令。Node 版本以 `package.json` 的 `engines` 为准，使用 `packageManager` 指定的 pnpm。依赖变更同步更新 `pnpm-lock.yaml`，不要生成 npm 锁文件。
- `pnpm install --frozen-lockfile` 安装锁定的依赖；`pnpm dev` 启动开发服务。
- `pnpm run check` 运行 `vue-tsc --noEmit`；`pnpm run build` 先检查类型，再构建到 `dist/`；`pnpm preview` 预览构建产物。
- 修改界面后，用浏览器检查实际交互及受影响的窄屏布局。修改查询、兼容性或代码格式时，验证匹配与不匹配的结果，覆盖相应版本边界。

## Nijika WASM

- 使用 npm 发布的 `nijika-wasm` bundler 包，从包入口直接导入 API 和类型。由 Vite 加载 WASM，不调用旧 `pkg-web` 的 `init()`，不依赖同级仓库、Rust 或 `wasm-pack`。
- 升级 `nijika-wasm` 时同步更新锁文件，检查开发服务和构建预览中的实际查询。不要手改包里的 WASM、JS 绑定或类型声明；由 `vite.config.js` 从已安装的包读取 `LICENSE` 并随构建分发。

## 代码入口与约束

- `src/App.vue` 负责公共页眉、页脚和站内导航；切页只替换正文。`src/navigation.ts` 生成链接并识别路径，`src/pages/` 存放页面组件。
- `index.html` 是唯一入口。保留 `/dependencies`、`/generator`、`/licenses` 的无尾斜杠路径及 Vite 的相对部署路径。静态托管须将这些页面请求回退到部署目录下的 `index.html`（内部重写，不重定向），保留 URL 和查询参数，已有资源仍直接返回。
- 依赖页用 `loader`、`version`、`format` 查询参数保存选择。刷新或打开分享链接时从 URL 恢复；设置变化时更新当前历史条目，保留其他查询参数。
- 查询界面组件放在 `src/components/dependencies/`，查询逻辑放在 `src/features/dependencies/`。
- `src/features/dependencies/loader-groups.ts` 定义加载器分组；同目录的 `loader-versions.ts` 获取各加载器支持的 Minecraft 版本。选择版本后自动查询，不增加提交按钮。
- 在 `src/features/dependencies/nijika.ts` 登记依赖坐标、仓库和匹配策略；同目录的 `dependency-view.ts` 负责匹配结果、稳定版筛选和卡片数据。复用 Nijika 的匹配结果，不在组件里另写一套规则。无匹配版本时不渲染对应卡片，仓库失败则保留错误提示。
- `src/features/dependencies/gradle.ts` 负责 Groovy、Kotlin 和 Maven 坐标。Gradle 插件使用 `gradleplugin` 和插件标记坐标，Gradle 代码生成 `plugins` 块，普通依赖仍生成 `dependencies` 块。
- 界面文案放在 `src/locales/zh-CN.ts` 和 `src/locales/en.ts`，同时更新两个语言文件，包括可访问标签和错误提示。`src/locales/i18n.ts` 负责注册和保存语言选择，不存放翻译词条。

## 样式与共用控件

- 页面和组件的专属样式放在对应 `.vue` 文件的 `<style scoped>` 中。`src/style.css` 只引入全局主题变量 `src/styles/theme.css` 和基础样式 `src/styles/base.css`。全局基础样式保留重置、焦点样式和 `.panel`、`.page-layout` 等跨页面样式。
- `src/components/AppDropdown.vue` 提供版本和语言菜单的外壳及选项样式。用 `:slotted()` 设置选项的共用样式；调用方如需调整触发器或面板，用 `:deep()` 限定在当前菜单内。保留 Esc、Tab 移出、外部点击及焦点恢复；点击菜单内空白处不关闭。
- 代码格式和 Parchment 切换复用 `src/components/SegmentedControl.vue`，由该组件负责分段样式及窄屏换行。调用方保留原生单选按钮和可访问标签。

## 图标

- 通用界面图标使用 Fluent UI System Icons，优先选用 `regular` 变体，如 `~icons/fluent/chevron-down-16-regular`。GitHub 仓库链接使用 Octicons 的 `~icons/octicon/mark-github-24`。通过 `unplugin-icons` 构建时导入，不接运行时图标 API，不手绘替代图标。
- 图标沿用 `currentColor`，按控件尺寸设置宽高。装饰性图标用 `aria-hidden="true"`；仅有图标的按钮和链接在控件本身设置已本地化的 `aria-label`。GitHub 仓库链接在新标签页打开。
- 复制控件复用 `src/components/CopyIcon.vue`，保留复制成功后的对勾和提示。复选框在强制颜色模式下保留原生图标回退。
- 保留 `public/licenses/` 下的 Fluent 和 Octicons 许可证，随构建产物分发。许可证页面分别展示网站和第三方许可证，不单列 Octicons。
