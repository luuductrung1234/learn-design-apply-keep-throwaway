#!/bin/sh
# Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
# Prints the GitHub MCP headers for .mcp.json. Reads GITHUB_PAT from .env, then from the environment.
# .env is parsed as text and never executed.

env_file="$(dirname "$0")/../../.env"
token=""
if [ -f "$env_file" ]; then
  token=$(sed -n 's/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}GITHUB_PAT[[:space:]]*=//p' "$env_file" | tail -n 1 | tr -d "\"' \t\r")
fi
[ -n "$token" ] || token=$GITHUB_PAT

case $token in
  '') echo "GITHUB_PAT not found. Add GITHUB_PAT=<token> to .env (see .env.example)." >&2; exit 1 ;;
  *[!A-Za-z0-9_]*) echo "GITHUB_PAT has unexpected characters. Check .env." >&2; exit 1 ;;
esac

printf '{"Authorization":"Bearer %s"}\n' "$token"
