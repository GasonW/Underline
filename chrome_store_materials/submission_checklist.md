# Underline - Chrome Web Store 上架清单

## 上架前检查 Pre-submission Checklist

### 技术要求 Technical Requirements
- [x] manifest.json 使用 Manifest V3
- [x] 所有权限已声明并最小化
- [x] 图标齐全 (16, 32, 48, 128 px)
- [x] 创建干净的 zip 包（不含 node_modules, .git 等）

### 材料准备 Materials Prepared
- [x] 隐私政策 (privacy_policy.md)
- [x] 英文描述 (description_en.md)
- [x] 中文描述 (description_zh.md)
- [x] 权限说明 (permissions_explanation.md)
- [x] 截图 (至少1张，建议5张)
- [x] 宣传图 (440×280 小宣传图 + 1400×560 marquee)

### 当前产物 Current Artifacts

- 上架包: `chrome_store_materials/underline_extension.zip`
- 截图: `chrome_store_materials/screenshots/screenshot-lookup.png`
- 截图: `chrome_store_materials/screenshots/screenshot-popup.png`
- 截图: `chrome_store_materials/screenshots/screenshot-settings.png`
- 小宣传图: `chrome_store_materials/screenshots/small-promo-440x280.png`
- Marquee 宣传图: `chrome_store_materials/screenshots/marquee-1400x560.png`
- 隐私政策 HTML: `chrome_store_materials/privacy_policy.html`
- 隐私表填报: `chrome_store_materials/privacy_dashboard_answers.md`
- 审核测试说明: `chrome_store_materials/test_instructions.md`

---

## 上架信息填写指南

### 基本信息

| 字段 | 内容 |
|------|------|
| **扩展名称** | Underline - AI Language Learning Assistant |
| **简短描述** | AI-powered language learning extension. Get instant word definitions, pronunciations, example sentences, and manage your vocabulary. |
| **分类** | 教育 / Education 或 生产力工具 / Productivity |
| **语言** | 英语、中文（简体） |

### 隐私政策
上传 `privacy_policy.md` 到你的 GitHub 仓库或个人网站，然后填写链接。

示例链接格式：
- GitHub: `https://github.com/你的用户名/Underline/blob/main/chrome_store_materials/privacy_policy.md`
- 或托管到 GitHub Pages

---

## 截图制作指南 Screenshot Guidelines

### 要求
- 尺寸: 1280×800 或 640×400 像素
- 格式: PNG 或 JPG
- 数量: 至少1张，建议5张

### 建议截图内容

1. **主界面截图** - 展示插件弹窗的主界面（生词本页面）
2. **查词功能截图** - 展示选中单词后的查词弹窗
3. **AI 释义截图** - 展示 AI 返回的详细单词解释
4. **设置页面截图** - 展示设置界面
5. **使用场景截图** - 在实际网页上使用的效果

### 制作方法

1. 打开 Chrome 开发者工具 (F12)
2. 点击设备工具栏图标（或按 Ctrl+Shift+M）
3. 设置自定义尺寸为 1280×800
4. 截取屏幕

或使用截图工具并调整到指定尺寸。

---

## 宣传大图制作指南 Promotional Image Guidelines

### 要求
- 尺寸: 1400×560 像素（首选）或 1280×800
- 格式: PNG 或 JPG
- 内容: 横幅风格，展示品牌和核心功能

### 设计建议

包含以下元素：
- Underline Logo（U + 下划线）
- 产品名称 "Underline"
- 标语：如 "AI-Powered Language Learning" 或 "智能语言学习助手"
- 简洁的功能图示

可使用 Figma、Canva 或 Photoshop 制作。

---

## 创建 ZIP 包

运行以下命令创建干净的上架 zip 包：

```bash
cd /Users/bytedance/Downloads/Underline
# 确保 dist 文件夹是最新构建的
npm run build
# 创建 zip 包
cd dist && zip -r ../chrome_store_materials/underline_extension.zip . -x "*.DS_Store"
```

---

## 提交流程

1. 访问 https://chrome.google.com/webstore/devconsole
2. 点击「新建项目」或「添加新商品」
3. 上传 `underline_extension.zip`
4. 填写上架信息（参考上方表格）
5. 上传截图和宣传图
6. 填写隐私政策链接
7. 选择发布方式（建议先选「受信任测试者」测试）
8. 提交审核

---

## 审核注意事项

审核可能需要 1-7 天，如果涉及以下情况可能更久：
- 使用 `<all_urls>` 权限
- 涉及 AI/远程 API 调用

常见退回原因及应对：
1. **权限解释不清** → 参考 permissions_explanation.md
2. **隐私政策缺失** → 确保链接有效
3. **功能描述不符** → 确保描述准确反映实际功能
