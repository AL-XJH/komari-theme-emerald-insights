# AL-XJH 定制版维护与安装

## 分支约定

- `main` 原样同步 [Chen017/komari-theme-emerald-insights](https://github.com/Chen017/komari-theme-emerald-insights) 的 `master`，不保存定制提交。
- `custom` 保存定制和上游合并，替代原 `upgrade/komari-suite`。
- 仓库默认分支保持 `main`。安装定制版使用 [Releases](https://github.com/AL-XJH/komari-theme-emerald-insights/releases)，源码开发切换到 `custom`。

## 本次发行版

[v2.3.0](https://github.com/AL-XJH/komari-theme-emerald-insights/releases/tag/v2.3.0)

从 Release 下载 `komari-theme-emerald-insights.zip` 并在 Komari 主题管理中导入。主题标识保持 `emerald-insights-mono`，原有设置沿用。CPU Steal 直接读取定制本体和 Agent。

下载后在资产所在目录运行 `sha256sum --check SHA256SUMS`。按需下载时可仅校验实际使用的文件，保留 LICENSE 等许可材料。

主题 ZIP 通过 113 项 Node 测试、58 项浏览器测试、类型检查和包结构校验。CPU Steal 使用配套的定制本体和 Linux Agent。没有访问或修改生产服务器。

## 后续同步

在已配置 upstream 远端的仓库内运行以下命令。主线推送使用正常的快进检查，发生历史改写时先复核差异。

```bash
git fetch upstream master
git push origin refs/remotes/upstream/master:refs/heads/main
git switch custom
git merge upstream/master
```

确认测试和构建通过后再推送 `custom`。本次没有设置定时同步任务。

