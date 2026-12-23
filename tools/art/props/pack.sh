#!/bin/bash
# rebuilds the packed files from the raw models
cd "$(dirname "$0")"; A=../../../assets/props; case ${1:-all} in kart|all) node pack.mjs $A/kart.bin "kart:body=22000,3400;wf=3600,360;wr=3600,360;sw=1700,300" ;;& drivers|all) L=; for d in Fiete Greta Hummel Jonna Kalle Merle Ole Möwe; do [ -e /home/user/pw/raw/d_$d.json ] && L="$L d_$d:d=11000,1500"; done; node pack.mjs $A/drivers.bin $L  ;;& street|all) L=; while read n b; do [ -e /home/user/pw/raw/$n.json ] && L="$L $n:$b"; done < budgets.txt; STEP=1 NQ=63 node pack.mjs $A/street.bin $L ;; esac
