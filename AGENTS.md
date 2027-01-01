# camp-workbench (platoon-ops) 项目规则

## 修复与改动后自动推送上线

在本项目（`C:\Users\Administrator\.gemini\antigravity\scratch\camp-workbench`）中完成代码修复或功能修改后，**无需再询问是否推送**，默认自动执行以下上线流程：

1. **构建验证**：先运行 `npm run build`（`tsc && vite build`），确保编译与打包 100% 通过。
2. **安全检查**：确认 `git status` 中不包含敏感文件（如 `.env`、`private_deploy/` 等），仅暂存本次改动相关文件。
3. **自动提交与推送**：使用清晰规范的 commit message（如 `fix: ...`）执行 `git commit` 并 `git push origin`，触发线上部署更新。
4. **回报结果**：在回复中简要汇报修改内容、验证结果与最新提交的 commit 哈希。
