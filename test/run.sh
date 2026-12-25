#!/bin/bash
# 跑全部测试（同时 3 个），结果在 test/out/：bash test/run.sh          只跑名字里带 gta 的：bash test/run.sh gta
cd "$(dirname "$0")/.." && mkdir -p test/out shots && : > test/out/_log.txt
grep "${1:-.}" test/all.txt | xargs -d '\n' -P 3 -I{} bash -c 'l="{}"; n="${l%%|*}"; timeout 280 env ${l#*|} </dev/null > test/out/$n.txt 2>&1; echo "$n exit $?" >> test/out/_log.txt'
echo "跑完 $(wc -l < test/out/_log.txt) 项，没过的："
{ grep -v "exit 0$" test/out/_log.txt; grep -HnE "FAIL|BAD|PAGE |TypeError|wrong [1-9]" test/out/*.txt; } || echo "没有"
