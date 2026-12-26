# Kira

简体中文 | [English](./README.md)

> [!WARNING]
> 本仓库的代码、文档与测试主要由 AI 编码助手生成或在其协助下编写，可能包含错误、遗漏或未经验证的实现。请在使用前自行审查与测试；作者不对因使用本项目造成的任何损失负责。

Kira 是面向 Minecraft 模组开发者的网页工具集。

## 查询依赖

选好加载器和 Minecraft 版本后，Kira 会自动查询匹配的依赖。你可以复制 Gradle 代码、Maven 坐标，或只复制版本号。

以使用 Kotlin DSL 的 Fabric 1.21.1 项目为例：

1. 在首页打开「查询依赖」，选择 Fabric，再搜索并选中 Minecraft `1.21.1`。页面会自动查询 Fabric Loader、Fabric API 和 Yarn 映射。
2. 将代码格式切换为 Kotlin，复制所需的代码到 `build.gradle.kts`。如果项目已经声明了依赖，也可以只复制版本号。
3. 要把查询条件发给别人，直接复制地址栏里的链接。上面的选择对应 `/dependencies?loader=fabric&version=1.21.1&format=kotlin`。

链接保存的是加载器、Minecraft 版本和代码格式，不会锁定依赖版本。仓库发布新版本后，再次打开同一个链接可能会看到不同的结果。

### 支持的工具链

| 加载器 | 可查询的依赖 |
| --- | --- |
| NeoForge | NeoForge、NeoGradle、ModDevGradle、Parchment |
| Minecraft Forge | Forge、ForgeGradle、ModDevGradle（旧版 Forge）、Parchment |
| Fabric | Fabric Loader、Fabric API、Yarn |
| Quilt | Quilt Loader、Quilt Mappings |

查询 NeoForge 或 Forge 时，在 Groovy 或 Kotlin 代码格式下方选择「导入方式」，加载器和 Parchment 的代码会一起更新。可选方式取决于 Minecraft 版本。只需要依赖坐标时，切换到「Maven 坐标」即可。

「仅显示正式版」筛选的是 Minecraft 版本列表。「仅稳定依赖版本」筛选的是查询结果。找不到某项依赖时，可以先取消后者，看看是否只有预发布版。仓库连接失败或请求超时会单独提示。

## 项目生成器

项目生成器用于创建 Minecraft 模组示例项目，目前还在开发中，暂未开放。

## 本地运行

推荐使用 Node.js 24 和 pnpm 12.16.1。完整的 Node.js 版本要求和 pnpm 版本见 [package.json](./package.json)。在仓库根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端里显示的本地地址。Kira 使用 Vue 3、TypeScript 和 Vite，浏览器通过 `nijika-wasm` 查询 Maven 仓库并匹配版本。无需启动后端服务或安装 Rust，但浏览器需要能访问相关仓库和加载器的版本接口。

## 构建与部署

```sh
pnpm run build
pnpm preview
```

`pnpm run build` 会先检查类型，再将静态文件写入 `dist/`。`pnpm preview` 用于本地预览构建结果。只检查类型时，运行 `pnpm run check`。

部署时发布 `dist/` 目录。仓库已提供 [Netlify 构建配置](./netlify.toml)和[路由重写规则](./public/_redirects)。使用其他静态托管服务时，让已有资源直接返回，将 `/dependencies`、`/generator` 和 `/licenses` 内部重写到 `/index.html`，保留原始 URL 和查询参数。这样直接打开分享链接或刷新页面时才不会返回 404。

## 许可证

Kira 使用 [MIT 许可证](./LICENSE)。第三方许可证可在网站的「许可证」页面查看。
