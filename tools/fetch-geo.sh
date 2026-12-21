#!/bin/sh
set -eu
dir="${1:-.geo-cache}"
mkdir -p "$dir"
curl -fSsG --compressed --data-urlencode 'data=[out:json][timeout:110][bbox:33.4087,-111.9478,33.4356,-111.9173];(way[building];relation[building];way["building:part"];way[highway];way[railway];way[water];way[natural=water];way[leisure];way[landuse];way[amenity];way[barrier];node[railway];node[public_transport];node[shop];node[amenity];node[place];node[natural=peak];node[natural=tree];node[tourism];node[entrance];);out body geom;' https://overpass-api.de/api/interpreter -o "$dir/campus.json"
curl -fSs 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=-111.9478,33.4087,-111.9173,33.4356&bboxSR=4326&imageSR=4326&size=568,598&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&adjustAspectRatio=false&compression=LZ77&f=image' -o "$dir/tempe.tif"
python3 tools/import_tempe.py "$dir"
