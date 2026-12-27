<!-- claude-projects-attribution: {"github_login":"andyszy"} -->
_Requested by **Andy** · [project thread](https://claude.ai/code/project/chan_01F3fV6DkUa2dhJZaiR12CAf?thread=cmsg_01F3fV6DkUa2dhJZaiR12CAf5NUq65jY4i6AUkWRTTR1yy)_

Around Insadong, the map data gives the wrong picture: Nakwon Arcade walled off the road that runs under it, Orakai Insadong Suites was a dark block, and Tapgol Park was an empty field with a few random blocks.

## What changed

- **Streets under buildings.** A landmark can now say where a street runs underneath it. The street stays at ground level, with its sidewalks and traffic, where the map calls it a tunnel.
- **Three original models:** Nakwon Arcade with its apartments and the covered part of Samil-daero, Orakai Insadong Suites, and Tapgol Park with its gate, walls, octagonal pavilion, pagoda in its glass case, monument, statue and trees. Two neighbours of the arcade are modelled too.
- **39 small buildings nearby** get an estimated number of storeys, because the map has none and many were drawn as towers.

There are no new packages, logos or likenesses of real people.

## How I tested it

- `npm test` (252 pass) and the production build.
- I rode under the arcade from south to north. The building never blocked the bike. With traffic on, the bike stopped twice for a few seconds and got going again.
- I loaded each link below from scratch by day, on top of your b0eb1f9, and by night on an earlier version.
- In a paired run on a busy computer, the view south of the arcade took 19.3 ms a frame before and 19.0 ms after (median). I haven't tested on a phone.

Places to look, after the `#`:

- Nakwon Arcade: `37.571332,126.987683,5!,kr,Seoul`
- Tapgol gate: `37.570290,126.988589,0!,kr,Seoul`
- Orakai from the park: `37.570632,126.988476,335!,kr,Seoul`

## Pictures

| Before | After |
| --- | --- |
| ![before, Tapgol Park gate](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/before-tapgol.jpg) | ![after, Tapgol Park gate](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/ins-tapgol.jpg) |
| ![before, the road to Nakwon Arcade](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/before-nakwon.jpg) | ![after, the road to Nakwon Arcade](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/ins-nakwon.jpg) |

The road under Nakwon Arcade:

![Samil-daero running under Nakwon Arcade](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/ins-arcade.jpg)

Inside Tapgol Park, with Orakai behind:

![Tapgol Park with Orakai Insadong Suites behind](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/ins-orakai.jpg)

From above:

![Tapgol Park, Nakwon Arcade and Orakai from above](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/ins-overview.jpg)

## What is still missing

- Shop fronts, column spacing, the 5.6 m headroom, roof equipment and tree positions are estimates.
- The storeys of the small buildings come from shadows in one satellite photo. Their colours and materials are invented.
- Video screens still hang on some low buildings near the arcade.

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

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01A4fDmeVzodP5WK3aVbnVLB
