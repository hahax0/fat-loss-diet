# fat-loss-diet：GitHub 推送踩坑与成功记录

> 仓库：https://github.com/hahax0/fat-loss-diet  
> 基线提交：`b18f691` — `chore: snapshot current fat-loss diet web app as baseline`  
> 本地标签：`v0.1.0`（Baseline UI before major redesign）  
> 记录目的：说明「为什么一开始不行、后来为什么可以」，并留下可复用步骤。

---

## 一、最终结论（先看这个）

**代码和 Git 命令本身大多没问题。** 真正卡住的是两件事叠在一起：

1. **网络：本机直连不上 GitHub（443）**，必须走可用的代理/梯子。  
2. **代理端口用错 / 梯子不稳定**：用了错误端口（例如 Clash API 端口、旧软件的 `10090`），或节点半通半断，就会出现 SSL 握手失败。

后来能成功，是因为同时满足了：

- 使用 **Hiddify**，且代理指向正确的 **混合端口 `2334`**
- 在同一 PowerShell 窗口里设置了：
  ```powershell
  $env:HTTPS_PROXY = "http://127.0.0.1:2334"
  $env:HTTP_PROXY  = "http://127.0.0.1:2334"
  ```
- 此时 `curl` 能拿到 GitHub 响应头，`git push` 才能把 `main` 推上去

---

## 二、为什么刚刚不行，现在可以了？

### 2.1 直连失败（最早一批报错）

典型报错：

```text
Failed to connect to github.com port 443 ... Could not connect to server
Recv failure: Connection was reset
```

含义：电脑访问不了 GitHub 的 443 端口（国内网络常见）。  
此时再怎么改 `git` 命令也没用，必须先解决网络。

### 2.2 代理「半通」：端口通了，TLS 仍失败

典型报错：

```text
HTTP/1.1 200 Connection established
curl: (35) schannel: failed to receive handshake, SSL/TLS connection failed
```

含义：

- `Connection established`：本地代理软件的端口能连上（隧道建起来了）
- `schannel ... handshake failed`：穿过代理之后，和 GitHub 的加密握手失败

常见原因：

- 节点质量差 / 超时 / 流量异常
- 开了「全局」但出口其实不通
- **端口选错**（见下一节）

### 2.3 端口选错（关键误区）

| 看到的名字 | 本次实际值 | 能不能给 Git 用 |
|------------|------------|-----------------|
| Clash API 端口 | `6756` | ❌ 不能（控制接口，不是流量代理） |
| 旧梯子本地端口 | `10090` | ❌ 换软件后已失效 |
| **混合端口（Mixed Port）** | **`2334`** | ✅ **给 curl / git 用这个** |
| 透明代理端口 | `2335` | ❌ 一般不用手动填 |
| 本地 DNS 端口 | `6450` | ❌ DNS，不是 HTTP 代理 |

「刚刚不行」有一段时间就是：环境变量还指向旧端口，或填了 API 端口，看起来像在设代理，实际上流量没走对。

### 2.4 浏览器登录失败，不等于推送一定失败

典型过程：

```text
info: please complete authentication in your browser...
fatal: 发送请求时出错。
fatal: 基础连接已经关闭: 发送时发生错误。
fatal: 由于远程方已关闭传输流，身份验证失败。
Username for 'https://github.com':
```

含义：Git Credential Manager 想用浏览器 OAuth，但这条授权链路在代理环境下容易断。  
网络修好后，有时浏览器授权一次就能过（本次成功推送时就是走了浏览器认证）；若反复失败，应改用 **Personal Access Token（PAT）** 填在 Password 处。

### 2.5 本次成功时发生了什么

1. Hiddify 已连接（例如美国节点），服务模式为系统代理  
2. 混合端口确认为 **`2334`**  
3. `curl.exe -I -x http://127.0.0.1:2334 https://github.com` 返回 GitHub 响应头（如 `Server: github.com`）  
4. 同一窗口设置 `HTTPS_PROXY` / `HTTP_PROXY` 后执行 `git push -u origin main`  
5. 输出出现：

```text
* [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

说明：**网络通路正确 + 认证完成 + 推送完成。**  
不是「Git 突然自己好了」，而是「代理指对了，且当时链路稳定」。

---

## 三、全过程时间线（按真实踩坑顺序）

### 阶段 A：初始化本地仓库

工作目录：`D:\Cursor_workspace\fat-loss-diet`

```powershell
cd D:\Cursor_workspace\fat-loss-diet
git init
git branch -M main
git add .
```

注意：首次 `git commit` 曾因未配置身份失败：

```text
Author identity unknown
```

需先设置（只需一次）：

```powershell
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
```

然后：

```powershell
git commit -m "chore: snapshot current fat-loss diet web app as baseline"
git tag -a v0.1.0 -m "Baseline UI before major redesign"
```

说明：标签必须在**至少有一次成功 commit 之后**才能打；否则会报 `Failed to resolve 'HEAD'`。

### 阶段 B：关联 GitHub 远程

在网页创建空仓库（不要勾选 README），例如：

`https://github.com/hahax0/fat-loss-diet.git`

若曾误填占位符 `<你的用户名>`，需改掉：

```powershell
git remote set-url origin https://github.com/hahax0/fat-loss-diet.git
git remote -v
```

### 阶段 C：多次 push 失败（网络/代理）

出现过的错误类型汇总：

1. 连不上 `github.com:443`  
2. 连接被重置  
3. 代理隧道建立后 SSL 握手失败  
4. 浏览器 OAuth 认证中途断流  

期间还容易误操作：

- 把两行命令粘成一行：`git push -u origin maingit push ...`  
- 在 `Username for 'https://github.com':` 后误输入命令而不是用户名  

### 阶段 D：换梯子（Hiddify）并找对端口

在 Hiddify「配置选项」中确认：

- **混合端口 = 2334** ← 正确  
- Clash API 端口 = 6756 ← 不要用于 Git  

### 阶段 E：测通后再 push（成功）

```powershell
cd D:\Cursor_workspace\fat-loss-diet

# 1) 测网络（必须通）
curl.exe -I -x http://127.0.0.1:2334 https://github.com

# 2) 当前窗口启用代理
$env:HTTPS_PROXY = "http://127.0.0.1:2334"
$env:HTTP_PROXY  = "http://127.0.0.1:2334"

# 3) 推送主分支
git push -u origin main
```

成功标志：

```text
branch 'main' set up to track 'origin/main'.
```

网页打开 https://github.com/hahax0/fat-loss-diet 能看到文件。

---

## 四、以后每次推送的标准步骤（可复用）

> 前提：Hiddify（或当前梯子）已连接；混合端口仍是 `2334`（若软件里改过端口，以软件显示为准）。

```powershell
cd D:\Cursor_workspace\fat-loss-diet

# A. 先测通（不通就换节点，先别 push）
curl.exe -I -x http://127.0.0.1:2334 https://github.com

# B. 给当前 PowerShell 设置代理（关掉窗口后要重设）
$env:HTTPS_PROXY = "http://127.0.0.1:2334"
$env:HTTP_PROXY  = "http://127.0.0.1:2334"

# C. 推送
git push
# 或第一次推新分支：
# git push -u origin 分支名
```

### 可选：让 Git 长期记住代理（省得每次设环境变量）

```powershell
git config --global http.proxy  http://127.0.0.1:2334
git config --global https.proxy http://127.0.0.1:2334
```

不用代理时取消：

```powershell
git config --global --unset http.proxy
git config --global --unset https.proxy
```

### 若浏览器登录又失败：改用 Token

1. 打开 https://github.com/settings/tokens  
2. Generate new token (classic)，勾选 **`repo`**  
3. 推送出现提示时：  
   - Username：`hahax0`  
   - Password：**粘贴 Token**（不是登录密码）  

可选：强制 GitHub 优先用 PAT 而不是浏览器：

```powershell
git config --global credential.https://github.com.gitHubAuthModes pat
```

---

## 五、版本保留与大改工作流（原目标）

目标：大改网页，同时保留当前效果与代码历史。

### 5.1 已完成

- [x] 本地 Git 初始化  
- [x] 基线 commit  
- [x] 本地标签 `v0.1.0`  
- [x] `main` 已推送到 GitHub  

### 5.2 建议立刻补做

推送标签（若尚未推送）：

```powershell
$env:HTTPS_PROXY = "http://127.0.0.1:2334"
$env:HTTP_PROXY  = "http://127.0.0.1:2334"
git push origin v0.1.0
```

开大改分支：

```powershell
git checkout -b feature/ui-redesign
```

之后在 `feature/ui-redesign` 上改页面；`main` / `v0.1.0` 仍是当前基线。

### 5.3 想看回旧版

```powershell
git checkout v0.1.0
# 看完回到大改分支
git checkout feature/ui-redesign
```

### 5.4 大改满意后合并发版

```powershell
git checkout main
git merge feature/ui-redesign
git tag -a v0.2.0 -m "Major UI redesign"
git push origin main
git push origin v0.2.0
```

---

## 六、排错速查表

| 现象 | 优先检查 |
|------|----------|
| `Could not connect to server` / 443 超时 | 梯子是否连接；是否直连被墙 |
| `Connection established` + `schannel handshake failed` | 节点是否可用；端口是否为**混合端口** |
| 用了 `6756` 仍失败 | 那是 API 端口，改用混合端口 |
| 浏览器 Authentication Succeeded，但 push 仍 fatal | 授权成功≠推送成功；重试 push 或改用 Token |
| `Username for 'https://github.com':` | 填用户名；Password 填 Token；不要在这里输入 git 命令 |
| `Author identity unknown` | 配置 `user.name` / `user.email` |
| `src refspec main does not match any` | 还没有任何 commit，先成功提交再 push |
| 代理环境变量设了仍无效 | 是否在**同一个** PowerShell 窗口；端口是否与 Hiddify 一致 |

---

## 七、安全提醒

- 不要提交 `.env`（仓库 `.gitignore` 已忽略）  
- Token（`ghp_...`）等同密码，不要发到聊天、截图、提交进仓库  
- 若 Token 泄露：立刻在 GitHub 撤销并重建  

---

## 八、一句话总结

**不行：** 直连 GitHub 失败，或代理端口/节点不对，再叠加浏览器登录链路不稳定。  
**可以：** Hiddify 已连接 + 使用混合端口 `2334` + 同一终端设置 `HTTP(S)_PROXY` + `git push` 完成认证。  

本地历史已经保住；云端 `main` 已有基线。接下来用分支做大改即可。
