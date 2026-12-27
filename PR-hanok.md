<!-- claude-projects-attribution: {"github_login":"andyszy"} -->
_Requested by **Andy** · [project thread](https://claude.ai/code/project/chan_01F3fV6DkUa2dhJZaiR12CAf?thread=cmsg_01F3fV6DkUa2dhJZaiR12CAf5NUq65jY4i6AUkWRTTR1yy)_

Bukchon, Ikseon-dong and Jeonju are known for their hanoks, but the map data rarely says that a house is one. The game drew brick and concrete blocks there.

## What changed

- **A rule that recognises a hanok.** In Korea, a small low building becomes a hanok when the map gives it a tiled or traditional Korean roof or calls it a hanok, or when it stands in one of three hanok quarters. Towers, flat roofs, offices, and brick, glass or concrete buildings stay as they are.
- **The houses.** They have curved tiled roofs that follow the real outline, courtyards, deep eaves with rafter ends, plaster or brick gables, and lattice windows. Bukchon has stone and brick street walls with gates, Ikseon-dong has shop fronts, and Jeonju has open lattice fronts.
- Far away, each house is a simple shape. There are no new packages or textures.

## How I tested it

- `npm test` (265 pass) and the production build. The tests cover which buildings count as hanoks, roofs over several outlines, finished gables, and gates that reach a sloping street.
- I loaded each link below from scratch by day, on top of your b0eb1f9, and by night on an earlier version.
- On an earlier version I compared an ordinary Seoul apartment district and a Kyoto street. Their buildings hadn't changed.
- In a paired run on a busy computer, Bukchon took 16.7 ms a frame before and after (median). Of three earlier paired runs, two held about 60 frames a second both ways, and one was slow in both, 21 ms before and 28 ms after. I haven't tested on a phone.

Places to look, after the `#`:

- Bukchon: `37.582490,126.983716,342!,kr,Seoul`
- Ikseon-dong: `37.573420,126.990175,0!,kr,Seoul`
- Jeonju: `35.815000,127.152500,0!,kr,Jeonju`

## Pictures

| Before | After |
| --- | --- |
| ![before, Ikseon-dong](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/before-ikseon.jpg) | ![after, Ikseon-dong](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/hanok-ikseon.jpg) |
| ![before, Bukchon](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/before-bukchon.jpg) | ![after, Bukchon](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/hanok-bukchon.jpg) |

Bukchon from above, a gate on the slope, and Jeonju:

![Bukchon from above](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/hanok-air.jpg)

![a house gate in Bukchon](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/hanok-gate.jpg)

![Jeonju](https://raw.githubusercontent.com/andyszy/jetpack-city/seoul-pictures/hanok-jeonju.jpg)

## What is still missing

- The Bukchon and Jeonju outlines are approximate. Ikseon-dong uses OpenStreetMap way 980200451.
- Some modern low houses inside the quarters will be drawn as hanoks, and some real ones will be missed. Seochon isn't included.
- At a few house corners in Bukchon, a thin post on the side wall stops slightly above the ground.
- Many courtyards are inferred from the size of the house.
- A link without `,kr` shows Western houses there, because the game then doesn't know the country.

## Sources

Map data: OpenStreetMap contributors (ODbL) and Overture Maps.

Photos, used for reference only. None is included in the game:

- [Ikseon-dong 익선동 October 1 2020 1.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_1.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 2.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_2.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 3.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_3.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 5.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_5.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 7.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_7.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 8.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_8.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 9.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_9.jpg), S h y numis, CC BY-SA 4.0
- [Ikseon-dong 익선동 October 1 2020 10.jpg](https://commons.wikimedia.org/wiki/File:Ikseon-dong_%EC%9D%B5%EC%84%A0%EB%8F%99_October_1_2020_10.jpg), S h y numis, CC BY-SA 4.0
- [View of Ikseon-dong from National Tax Service Jongno District Office.jpg](https://commons.wikimedia.org/wiki/File:View_of_Ikseon-dong_from_National_Tax_Service_Jongno_District_Office.jpg), 오모군, CC BY 3.0
- [Nudonggung 1-gil.jpg](https://commons.wikimedia.org/wiki/File:Nudonggung_1-gil.jpg), 오모군, CC BY 3.0
- [Nudonggung 3-gil.jpg](https://commons.wikimedia.org/wiki/File:Nudonggung_3-gil.jpg), 오모군, CC BY 3.0
- [Bukchon Hanok Village 01.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_01.jpg), Bgag, CC0
- [Bukchon Hanok Village 03.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_03.jpg), Bgag, CC0
- [Bukchon Hanok Village 05.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_05.jpg), Bgag, CC0
- [Bukchon Hanok Village 08.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_08.jpg), Bgag, CC0
- [Bukchon Hanok Village 20150119 01 (16134966930).jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_20150119_01_(16134966930).jpg), Republic of  Korea from Seoul, Republic of Korea, CC BY-SA 2.0
- [Bukchon Hanok Village 20150119 05 (16296408726).jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_20150119_05_(16296408726).jpg), Republic of  Korea from Seoul, Republic of Korea, CC BY-SA 2.0
- [Bukchon Hanok Village 20150119 12 (16322350815).jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_20150119_12_(16322350815).jpg), Republic of  Korea from Seoul, Republic of Korea, CC BY-SA 2.0
- [Bukchon Hanok Village Mar 2025 04.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_Mar_2025_04.jpg), Epicgenius, CC BY-SA 4.0
- [Bukchon Hanok Village Mar 2025 09.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_Mar_2025_09.jpg), Epicgenius, CC BY-SA 4.0
- [Bukchon Hanok Village Mar 2025 14.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_Mar_2025_14.jpg), Epicgenius, CC BY-SA 4.0
- [Bukchon Hanok Village in Seoul.jpg](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_in_Seoul.jpg), Stevenliuyi, CC BY-SA 4.0
- [계동에서 남산을 향해 바라본 도심.jpg](https://commons.wikimedia.org/wiki/File:%EA%B3%84%EB%8F%99%EC%97%90%EC%84%9C_%EB%82%A8%EC%82%B0%EC%9D%84_%ED%96%A5%ED%95%B4_%EB%B0%94%EB%9D%BC%EB%B3%B8_%EB%8F%84%EC%8B%AC.jpg), Unknown authorUnknown author, KOGL Type 1
- [20240727 Jeonju Hanok Village 003.jpg](https://commons.wikimedia.org/wiki/File:20240727_Jeonju_Hanok_Village_003.jpg), Jjw, CC BY 4.0

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01A4fDmeVzodP5WK3aVbnVLB
