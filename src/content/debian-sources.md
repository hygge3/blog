---
title: Debian 更换软件源
date: 2023-06-12
description: Debian 更换软件源：按版本备份原有源、替换为镜像站并更新，兼容 Debian 12+ 的 deb822 格式。
tags: Debian, 软件源
---

## 确认版本

```bash
cat /etc/debian_version
```

- Debian 12（bookworm）及以后：默认使用 `/etc/apt/sources.list.d/debian.sources`（deb822 格式）
- Debian 11 及以前：使用 `/etc/apt/sources.list`

## 备份原有的源

```bash
# Debian 12+
sudo cp /etc/apt/sources.list.d/debian.sources /etc/apt/sources.list.d/debian.sources.backup

# Debian 11 及以前
sudo cp /etc/apt/sources.list /etc/apt/sources.list.backup
```

## 选择源

常用镜像站：<https://mirrors.quickso.cn>

## 更换源

把默认的 `deb.debian.org` 替换为镜像站域名即可，`debian-security` 也包含在内。

Debian 12+：

```bash
sudo sed -i 's|deb.debian.org|mirrors.quickso.cn|g' /etc/apt/sources.list.d/debian.sources
cat /etc/apt/sources.list.d/debian.sources
```

Debian 11 及以前：

```bash
sudo sed -i 's|deb.debian.org|mirrors.quickso.cn|g' /etc/apt/sources.list
cat /etc/apt/sources.list
```

也可以手动编辑上述文件，把 `URIs`（或 `deb http://...`）里的域名换成镜像站。

## 更新源

```bash
sudo apt update
```

## 更新软件

```bash
sudo apt upgrade
```

修复损坏的软件包，尝试卸载出错的包，重新安装正确版本的：

```bash
sudo apt -f install
```

> 推荐使用一键换源脚本
> <https://linuxmirrors.cn/>
>
> ```bash
> bash <(curl -sSL https://linuxmirrors.cn/main.sh)
> ```
