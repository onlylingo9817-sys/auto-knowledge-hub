#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null;then
 echo "本机需要 Node.js 20 或以上版本。可直接打开 HTML 使用离线导入。"
 exit 1
fi
echo "仅在自己的电脑上使用。请输入有文档阅读权限的飞书 user_access_token，输入时不显示。"
echo "直接回车可试用未授权界面。凭证不会写入文件。"
read -rs FEISHU_ACCESS_TOKEN
echo
export FEISHU_ACCESS_TOKEN
exec node ./飞书连接器.mjs
