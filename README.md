# Three Seoul landmarks for OpenCities

Orakai Insadong Suites, Nakwon Arcade and Tapgol Park as glTF binaries, ready for `npm run landmark` in [OpenCities](https://github.com/william-wei-zhu/opencities). They come from [Jetpack City pull request 10](https://github.com/dannomayernotabot/jetpack-city/pull/10), commit `aefc8ac`. This branch holds only the models and shares no history with the game.

| File | Position (lat, lon) | Turn | Height | Size, east-west by north-south | Triangles |
| --- | --- | --- | --- | --- | --- |
| [orakai-insadong-suites.glb](orakai-insadong-suites.glb) | 37.573003, 126.987309 | 0 | 91 m roof edge, 105 m mast | 40 by 59 m | 16,718 |
| [nakwon-arcade.glb](nakwon-arcade.glb) | 37.572626, 126.987932 | 0 | 62 m | 89 by 171 m | 14,158 |
| [tapgol-park.glb](tapgol-park.glb) | 37.571206, 126.988295 | 0 | 14 m | 90 by 160 m | 37,023 |

Meters, up +Y, east +X, north -Z, street level at y = 0. Foundations reach about 1.5 m below that. The position is the model's origin, so always pass `--at`. No Draco or Meshopt compression.

![The three models](preview.jpg)

## Import

Run from an OpenCities checkout that already has the Seoul map. Set `PLACE` to its folder, `MODELS` to this folder, and `BY` to the GitHub username to credit.

```sh
SOURCE=https://github.com/andyszy/jetpack-city/tree/opencities-seoul-models
npm run landmark -- $PLACE $MODELS/orakai-insadong-suites.glb --building w1214925482 --name "Orakai Insadong Suites" --at "37.573003, 126.987309" --by $BY --source $SOURCE --license MIT
npm run landmark -- $PLACE $MODELS/nakwon-arcade.glb --building <map id> --name "Nakwon Arcade" --at "37.572626, 126.987932" --by $BY --source $SOURCE --license MIT
npm run landmark -- $PLACE $MODELS/tapgol-park.glb --building <map id> --hollow --name "Tapgol Park" --at "37.571206, 126.988295" --by $BY --source $SOURCE --license MIT
```

Only Orakai's OpenStreetMap id is known here. Look the other two up in the place's `facts.json` or on OpenStreetMap.

## After importing

- **Nakwon Arcade stands over a road.** Samil-daero runs under it between the columns, with about 5.6 m of headroom. Set `"open": true` in `models/nakwon-arcade.json` so people can go through, keep the road, and walk and drive under it both ways.
- **Nakwon and Tapgol may replace several map buildings.** List any others that they cover in `--replaces`, such as the arcade's apartment block, and the gate, pavilions and offices in the park.
- **Tapgol Park is a whole park,** with its wall, gate, pagoda, pavilions, monuments, benches and lamps. Set `"open": true` in `models/tapgol-park.json`. The game fits its parts to sloping ground. This file is flat, so check the walls against the land.
- Check that the area is a park and not a baseball field.

## Left out or simplified

- Tapgol's trees and paving, because OpenCities draws its own.
- The glass case around Tapgol's pagoda. Its frame and roof remain. OpenCities glass isn't see-through and would hide the pagoda.
- Windows are flat panes. The game draws them with a shader that a .glb can't carry.

## Estimated

Shop fronts, column spacing, the 5.6 m headroom and roof equipment are estimates. Orakai's height is OpenStreetMap's. Confirm heights with a better source before adding them to `buildings/`.

## Tested

On 2026-12-27 all three imported without errors into a throwaway copy of an OpenCities place (main at `5f034cc5`). Each came to between 49 and 152 KB up close. They have not been seen on a real Seoul map in OpenCities.

## License and credit

The models are MIT, Copyright (c) 2026 dannomayernotabot. Keep [LICENSE](LICENSE) with any copy, and put the notice in the place's `SOURCES.md`. Outlines come from OpenStreetMap, © OpenStreetMap contributors, ODbL. The signs are drawn from scratch and no photo is included.

`exporter/` holds the script that made the files. It runs as `.glb-export/` inside a Jetpack City checkout at the commit above, with `npx vite --port 5333` running, through `node .glb-export/run.cjs`.

## Sources

Map data: OpenStreetMap contributors (ODbL) and Overture Maps. Orakai's height is from OpenStreetMap (way 1214925482).

Photos, used for reference only. None is included in the game:

- [Tapgol park main.jpg](https://commons.wikimedia.org/wiki/File:Tapgol_park_main.jpg), Integral, CC BY-SA 2.0 kr
- [아리랑 3A호가 촬영한 대한민국 서울 종로구 탑골공원 (818).jpg](https://commons.wikimedia.org/wiki/File:%EC%95%84%EB%A6%AC%EB%9E%91_3A%ED%98%B8%EA%B0%80_%EC%B4%AC%EC%98%81%ED%95%9C_%EB%8C%80%ED%95%9C%EB%AF%BC%EA%B5%AD_%EC%84%9C%EC%9A%B8_%EC%A2%85%EB%A1%9C%EA%B5%AC_%ED%83%91%EA%B3%A8%EA%B3%B5%EC%9B%90_(818).jpg), Korea Aerospace Research Institute, KOGL Type 1
- [Entrance to Tapgol Park.jpg](https://commons.wikimedia.org/wiki/File:Entrance_to_Tapgol_Park.jpg), GtDX8NNO3Efn2oF6q0s3, CC BY-SA 4.0
- [Tapgol park March 01 1919 Independence Movement.jpg](https://commons.wikimedia.org/wiki/File:Tapgol_park_March_01_1919_Independence_Movement.jpg), GtDX8NNO3Efn2oF6q0s3, CC BY-SA 4.0
- [201609 탑골공원.jpg](https://commons.wikimedia.org/wiki/File:201609_%ED%83%91%EA%B3%A8%EA%B3%B5%EC%9B%90.jpg), Hangidan, CC BY-SA 4.0
- [201609 원각사지 십층석탑.jpg](https://commons.wikimedia.org/wiki/File:201609_%EC%9B%90%EA%B0%81%EC%82%AC%EC%A7%80_%EC%8B%AD%EC%B8%B5%EC%84%9D%ED%83%91.jpg), Hangidan, CC BY-SA 4.0
- [Korea-Seoul-Tapgol Pavilion Park 0094-06.JPG](https://commons.wikimedia.org/wiki/File:Korea-Seoul-Tapgol_Pavilion_Park_0094-06.JPG), Steve46814, CC BY-SA 3.0
- [Korea-Seoul-Tapgol Park Wongaksa Monument 0091&2-06.jpg](https://commons.wikimedia.org/wiki/File:Korea-Seoul-Tapgol_Park_Wongaksa_Monument_0091%262-06.jpg), Steve46814, CC BY-SA 3.0
- [Seoul-Tapgol.Park-01.jpg](https://commons.wikimedia.org/wiki/File:Seoul-Tapgol.Park-01.jpg), Neaners (a flickr user), CC BY 2.0
- [Janggi near Tapgol Park, Seoul.jpg](https://commons.wikimedia.org/wiki/File:Janggi_near_Tapgol_Park,_Seoul.jpg), Tristan Surtel, CC BY-SA 4.0
- [Tapgol Park, Seoul.jpg](https://commons.wikimedia.org/wiki/File:Tapgol_Park,_Seoul.jpg), Tristan Surtel, CC BY-SA 4.0
- [Topgol 190913, cropped.jpg](https://commons.wikimedia.org/wiki/File:Topgol_190913,_cropped.jpg), Great Brightstar, CC BY-SA 4.0
- [Topgol 190913.jpg](https://commons.wikimedia.org/wiki/File:Topgol_190913.jpg), 명재동, CC BY-SA 4.0
- [서울 원각사지 십층석탑 전경.jpg](https://commons.wikimedia.org/wiki/File:%EC%84%9C%EC%9A%B8_%EC%9B%90%EA%B0%81%EC%82%AC%EC%A7%80_%EC%8B%AD%EC%B8%B5%EC%84%9D%ED%83%91_%EC%A0%84%EA%B2%BD.jpg), 문화재청, KOGL Type 1
- [Tapgol Park Pagoda.jpg](https://commons.wikimedia.org/wiki/File:Tapgol_Park_Pagoda.jpg), The Chosun Bimbo (a Flickr user), CC BY 2.0

Text about Nakwon Arcade: [Korean Wikipedia](https://ko.wikipedia.org/wiki/낙원상가), [Seoul Shinmun](https://www.seoul.co.kr/news/2016/05/31/20160531017002), Mediahub Seoul ([1](https://mediahub.seoul.go.kr/archives/957151), [2](https://mediahub.seoul.go.kr/archives/1504471)), [Bizwatch](https://news.bizwatch.co.kr/article/real_estate/2017/02/16/0016), [Bravo](https://bravo.etoday.co.kr/view/atc_view/8019).

