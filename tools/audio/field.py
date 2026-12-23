"""Recordings of real places and people, all CC0 from Freesound (https://freesound.org/s/<number before the underscore>/),
and of a live band."""
import hashlib, os, urllib.request
from real import CACHE
from dsp import *

CDN = 'https://cdn.freesound.org/previews/'
TAPES = {  # name: (number on the server, recordist, title, sha256)
    'hauptbahnhof': ('741736_2332564', 'MaciekKubera', 'Berlin Hauptbahnhof Atmosfera AmbiX', '50223b119230913a424a6bfe62511f45dc5e26f9739ab81227e4d8c4935b1d58'),
    'storm': ('876000_19205925', 'SignatureSoundsOrg', 'Storm Boelo Heavy Wind Gusts 3', '568fcadaec0770c99e247f36476c71fcb08073081d51b1df473cb62d01ef1890'),
    'skaters': ('260707_4539217', 'darthbaul', 'Skating people on lake', '516bb669cd3f43f8177fe874a10ac2acb972e2ffac6c604f8643da8197afe890'),
    'foyer': ('546676_5637404', 'trezz77', 'Crowd talking / murmur', '314108ecca45259fc9f8a3eadaa203396676d0c3d21850e14bcd4b0efc00bf33'),
    'marathon': ('198942_563844', 'jusufa', 'Marathon Germany - Medium Cheering Clapping and Rattle', '6fdc8bcc74181de945d6e288a19f023bd01d62a524d5b987ff843d7f226c6aeb'),
    'stadium': ('528799_11431915', 'D.jones', '19 Football Crowd - Reaction To Goal', '06b918aa8986ac38bd5f189f0038b08f4194760f36801f5e588093cd842a6235'),
    'fans': ('500250_1661766', 'felix.blume', 'Soccer fans screaming and playing drums in a small stadium of Chile', '07ecb2efbf67c69617531034916ec8278a458e14f99e450e860ac058df666c92'),
    'hafengeburtstag': ('353436_185417', 'ckater', 'Hamburg Port Anniversary 2013 mixed', '1b637d9461c6daf1534fbb37959a284fd6e57addd6bab84c0e548e1f4fe839b7'),
    'millerntor': ('829456_3625328', 'itmightgetloud', 'Millerntor Stadium Crowd Reaction Mood Waves', '41b928d988ea51bfdc75376eae09ea5d98eeeead5b8fae82bf0beda2af870ca4'),
    'fireworks': ('843937_9365098', 'Matteo_Fusi', 'New Year Fireworks In The Distance With Shouts And Urban Echo', 'b1b2f336c63295faad0041de79b5f6951873c8464ccc1b8b836a2c1f2363b21a'),
    'beach': ('608271_2282212', 'szegvari', 'Beach Garden Peoples Chat Party Birds Water', '007a4bbb779a69f8b7331002720522cd15a9867d00d197e46bf0e217149be2d5'),
    'tunnel': ('679103_12704565', 'IlMotografo', 'Walking in a stone tunnel', '9e3854b9ee49ad2f5cfb6f6e54d0e10bb35e1bf4396d02df48602c8f3a383657'),
    'pride': ('348432_2549002', 'Hitrison', 'L.A. Gay Pride Parade - Parade Time!', 'd8791833ff16416ee966ca354f01ec1c56286047df28b69b7cda9215bd6b2fa3'),
    'bar': ('573840_3010666', 'Eightmate', 'Jazz Bar People Ambience (La Fontaine, Copenhagen)', '465056894e340e270ac000442959cee21dba7423cfade45464382ed23d0bb642'),
    'harbour-storm': ('813231_1433145', 'nicola_ariutti', 'Storm over the harbour pt.2', '9c9e45c5f0b7ff01fc2d390dfff58b912ababb7bbc7300d52a60587e9bb32530'),
    'funfair': ('535909_2061858', 'Garuda1982', 'funfair atmo', '31c37156a275b078e027357f9c8ba7577ea1fdae458044fd0520724671f7c2c8'),
    'rainforest': ('737513_3312507', 'alberto_cendra_woodman', 'Amazon Jungle in the Morning at Rainforest Tambopata', 'c7c552433b507af47965b1fe2e3c3c5f753d5f98cb6acaa17683cf7356d70a31'),
    'demo': ('204756_2352202', 'nikitralala', 'demo_berlin', '8b0f0558858278882a5cd23ecf1f89518526b354125b10e03a4d5ff6f847373e'),
    'weihnachtsmarkt': ('457618_627541', 'Pfannkuchn', 'Christmas Market Hamburg - People passing and talking', 'e2acd5e52e3e528699c53a1f2e8e4076350d26bd5f1d4cfb488ea9930959eb82'),
    'landungsbruecken': ('342878_627541', 'Pfannkuchn', 'Distant harbour noise in a windy night, Hamburg Landungsbrücken', '3c82b46def085268d4b0652b17053f85fef15722817c2dddbb6833cbd4df785e'),
    'santa': ('110641_1903175', 'canucklovingbrit', 'santa - ho ho ho #1', '234c54a63ba13f1cb615935faf8da08befb0f09b03bb0a6f3377138e5952f6ae'),
}
BAND = {  # name: (address, sha256), public domain
    # "Silent Nights" (Gruber, 1818) by the Concert Band of the United States Air Force Band of the Rockies, from "Holiday Brass", 2000
    'silent-nights': ('https://upload.wikimedia.org/wikipedia/commons/7/7e/Silent_Nights_-_Concert_Band_-_United_States_Air_Force_Band_of_the_Rockies.mp3', 'b756ddff568c03260455429de5b63bd350cffe577df4982ab8735eb48f94a49a'),
}


def cut(name, start, sec):
    """A piece of a recording, in stereo."""
    if name in BAND:
        url, want = BAND[name]
    else:
        file, _, _, want = TAPES[name]
        url = f'{CDN}{int(file.split("_")[0]) // 1000}/{file}-hq.mp3'
    home = os.path.join(CACHE, 'field', name + '.mp3')
    if not os.path.exists(home):
        os.makedirs(os.path.dirname(home), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'KartingAudioTool/1.0'}), timeout=300) as r:
            data = r.read()
        if hashlib.sha256(data).hexdigest() != want:
            raise RuntimeError(f'{name} is not the recording we checked')
        with open(f'{home}.{os.getpid()}', 'wb') as f:
            f.write(data)
        os.replace(f.name, home)
    with pb.io.AudioFile(home).resampled_to(SR) as f:
        f.seek(n_(start))
        x = f.read(n_(sec)).T.astype(float)
    return np.repeat(x, 2, 1) if x.shape[1] == 1 else x


def tape(name, start, sec, blend=2.5, even=0.6):
    """A seamless stereo loop from a recording. `even` 0..1 holds back its loudest moments."""
    x = cut(name, start, sec + blend)
    e = np.sqrt(uniform_filter1d((x ** 2).mean(1), n_(1.5))) + 1e-6
    x = x * ((np.median(e) / e) ** even)[:, None]
    n, k = n_(sec), n_(blend)
    w = np.sin(np.linspace(0, np.pi / 2, k))[:, None]
    x[:k] = x[:k] * w + x[n:n + k] * w[::-1]
    return x[:n] * db(-24 - loudness(x[:n]))
