# Playwright 测试

## 运行测试

```bash
# 运行所有测试
npm test

# 以 UI 模式运行（推荐，可视化调试）
npm run test:ui

# 以有头模式运行（看到浏览器操作）
npm run test:headed

# 查看测试报告
npm run test:report
```

## 录制测试

使用 Playwright 的 codegen 工具录制用户操作：

```bash
npx playwright codegen http://localhost:5173
```

这会打开浏览器，你的所有操作都会被自动转换为测试代码。

## 测试文件结构

- `tests/dashboard.spec.js` - 主要的仪表板功能测试
- `playwright.config.js` - Playwright 配置文件

## 调试测试

如果测试失败，Playwright 会自动：
- 截图保存到 `test-results/`
- 生成 HTML 报告
- 记录失败时的 trace（可以回放）

## 注意事项

1. 测试会自动启动开发服务器（`npm run dev`）
2. 确保后端 API 可访问（或使用 mock 数据）
3. 根据实际的 DOM 结构调整选择器
