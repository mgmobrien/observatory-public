#!/bin/sh
# Cuts the site's font in two: what nearly every page needs, and the rest. The ranges are the ones in
# src/styles/globals.css. Needs `pip install fonttools brotli`. Run it from the top of the repository.
set -e
font=static/fonts/Geist/geist.woff2
range() {
	grep 'unicode-range' src/styles/globals.css | sed -n "$1p" | sed 's/.*unicode-range: *//; s/[; ]//g'
}
cut_out() {
	pyftsubset "$font" --unicodes="$1" --flavor=woff2 --output-file="src/styles/fonts/$2.woff2" \
		--layout-features='kern,liga,calt,ccmp,locl,mark,mkmk,tnum,frac,rlig'
}
cut_out "$(range 1)" geist-latin
cut_out "$(range 2)" geist-other
