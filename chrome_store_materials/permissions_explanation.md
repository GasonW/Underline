# Underline - 权限说明 / Permissions Explanation

本文档详细说明 Underline 插件所需的每项权限及其用途，用于 Chrome Web Store 审核。

---

## 权限列表

### 1. activeTab
**用途 / Purpose:**
- **中文**: 允许插件在用户主动点击插件图标或使用右键菜单时，访问当前活动标签页的内容。这是实现"选中文本查词"功能的必要权限。
- **English**: Allows the extension to access the content of the currently active tab when the user explicitly clicks the extension icon or uses the context menu. This is essential for the "select text to lookup" feature.

**为什么需要 / Why needed:**
- 当用户选中网页上的单词并触发查词功能时，插件需要读取选中的文本
- 这是一个临时性权限，仅在用户主动操作时生效

---

### 2. storage
**用途 / Purpose:**
- **中文**: 允许插件使用 Chrome 的本地存储功能，保存用户的设置和生词本数据。
- **English**: Allows the extension to use Chrome's local storage to save user settings and vocabulary data.

**为什么需要 / Why needed:**
- 存储用户的 OpenAI API Key（加密存储在本地）
- 存储用户的生词本数据
- 保存用户偏好设置（如自定义 Base URL、选择的模型等）

---

### 3. scripting
**用途 / Purpose:**
- **中文**: 允许插件在网页中注入脚本，以实现选词查询的交互功能。
- **English**: Allows the extension to inject scripts into web pages to enable the word selection and lookup interaction.

**为什么需要 / Why needed:**
- 检测用户在网页上选中的文本
- 在用户选中单词时显示查词弹窗
- 实现网页内的交互式查词体验

---

### 4. contextMenus
**用途 / Purpose:**
- **中文**: 允许插件在浏览器右键菜单中添加"使用 Underline 查询"选项。
- **English**: Allows the extension to add a "Look up with Underline" option to the browser's right-click context menu.

**为什么需要 / Why needed:**
- 提供便捷的查词入口
- 用户可以选中文本后右键点击快速查词
- 提升用户体验，符合常见的浏览器交互习惯

---

## Host Permissions

### <all_urls>
**用途 / Purpose:**
- **中文**: 允许内容脚本在所有网页上运行，以便用户可以在任何网站上使用选词查询功能。
- **English**: Allows content scripts to run on all web pages so users can use the word lookup feature on any website.

**为什么需要 / Why needed:**
- 用户可能在任何网站上阅读英文内容（新闻、博客、文档等）
- 为了提供一致的使用体验，需要在所有网页上启用查词功能
- 内容脚本仅用于检测选中文本和显示查词弹窗，不会收集或传输用户的浏览数据

---

## 隐私承诺 / Privacy Commitment

1. **本地存储**: 所有用户数据都存储在本地浏览器中
2. **最小数据传输**: 仅将用户选中的单词发送到 OpenAI API 进行查询
3. **无追踪**: 不收集用户浏览历史、不追踪用户行为
4. **用户控制**: 用户可随时删除所有存储的数据

---

## 审核人员注意 / Note for Reviewers

本插件的所有权限都是实现核心功能（AI 智能查词）所必需的最小权限集。我们严格遵循权限最小化原则，不请求任何非必要的权限。
