-- Options are automatically loaded before lazy.nvim startup
-- Default options that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/options.lua
-- Add any additional options here

-- mason.nvim 是 cmd-only 懒加载，其 PATH 注入/$MASON 设置可能晚于 FileType(java)
-- 触发的 nvim-jdtls opts 求值（exepath("jdtls") 得到空串、lombok 路径展开为
-- /share/jdtls/lombok.jar），导致 jdtls spawn 失败（EACCES: cmd: ''）。
-- 在启动早期（本文件先于所有插件加载）直接注入 mason 环境，彻底消除时序耦合；
-- 与 mason.nvim setup 时的注入幂等。所有 mason 工具（jdtls、google-java-format、
-- sqlfluff 等）统一受益，无需再逐处拼接 mason 绝对路径。
local mason_dir = vim.fn.stdpath("data") .. "/mason"
vim.env.MASON = mason_dir
vim.env.PATH = mason_dir .. "/bin:" .. vim.env.PATH

-- 使用系统剪贴板，y/p 直接跨实例
vim.o.clipboard = "unnamedplus"
