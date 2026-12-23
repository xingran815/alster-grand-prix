#!/bin/bash
# go.sh script pack : rebuild one family
cd "$(dirname "$0")"; nice /home/user/tools/bv/bin/python $1.py 2>&1 | grep -v "^$" | tail -${3:-12} && ./pack.sh $2 | tail -${3:-12}
