"""Recordings of real places and people, all CC0 from Freesound (https://freesound.org/s/<number before the underscore>/),
and two voices, CC BY-SA 4.0 from Wikimedia Commons."""
import hashlib, os, urllib.request
from real import CACHE
from dsp import *

CDN = 'https://cdn.freesound.org/previews/'
TAPES = {  # name: (number on Freesound or address, sha256); recordists and titles are in audio/CREDITS.md
    'hauptbahnhof': ('741736_2332564', '50223b119230913a424a6bfe62511f45dc5e26f9739ab81227e4d8c4935b1d58'),
    'storm': ('876000_19205925', '568fcadaec0770c99e247f36476c71fcb08073081d51b1df473cb62d01ef1890'),
    'skaters': ('260707_4539217', '516bb669cd3f43f8177fe874a10ac2acb972e2ffac6c604f8643da8197afe890'),
    'foyer': ('546676_5637404', '314108ecca45259fc9f8a3eadaa203396676d0c3d21850e14bcd4b0efc00bf33'),
    'marathon': ('198942_563844', '6fdc8bcc74181de945d6e288a19f023bd01d62a524d5b987ff843d7f226c6aeb'),
    'stadium': ('528799_11431915', '06b918aa8986ac38bd5f189f0038b08f4194760f36801f5e588093cd842a6235'),
    'fans': ('500250_1661766', '07ecb2efbf67c69617531034916ec8278a458e14f99e450e860ac058df666c92'),
    'hafengeburtstag': ('353436_185417', '1b637d9461c6daf1534fbb37959a284fd6e57addd6bab84c0e548e1f4fe839b7'),
    'millerntor': ('829456_3625328', '41b928d988ea51bfdc75376eae09ea5d98eeeead5b8fae82bf0beda2af870ca4'),
    'fireworks': ('843937_9365098', 'b1b2f336c63295faad0041de79b5f6951873c8464ccc1b8b836a2c1f2363b21a'),
    'pool': ('432326_2061858', '739245d40b83f093f4ef6f91320b8495b4bb4db271208dc169d6a83e89340f9c'),
    'grasshoppers': ('538794_11519060', 'fd3534b0fa68b982531c246589020a792f4176568fdcb2ab7c2d00bb94677ace'),
    'tunnel': ('679103_12704565', '9e3854b9ee49ad2f5cfb6f6e54d0e10bb35e1bf4396d02df48602c8f3a383657'),
    'pride': ('348432_2549002', 'd8791833ff16416ee966ca354f01ec1c56286047df28b69b7cda9215bd6b2fa3'),
    'club': ('783102_230160', 'c5f158ee0b28236b78876513456d46af91305c99f9a46b1293a1a2554931f79f'),
    'cheers': ('574854_97550', '6c5b7021244409cc131323ee3d180568b5eef7506e71732d98e5952f2603a397'),
    'harbour-storm': ('813231_1433145', '9c9e45c5f0b7ff01fc2d390dfff58b912ababb7bbc7300d52a60587e9bb32530'),
    'funfair': ('535909_2061858', '31c37156a275b078e027357f9c8ba7577ea1fdae458044fd0520724671f7c2c8'),
    'rainforest': ('737513_3312507', 'c7c552433b507af47965b1fe2e3c3c5f753d5f98cb6acaa17683cf7356d70a31'),
    'demo': ('204756_2352202', '8b0f0558858278882a5cd23ecf1f89518526b354125b10e03a4d5ff6f847373e'),
    'weihnachtsmarkt': ('457618_627541', 'e2acd5e52e3e528699c53a1f2e8e4076350d26bd5f1d4cfb488ea9930959eb82'),
    'landungsbruecken': ('342878_627541', '3c82b46def085268d4b0652b17053f85fef15722817c2dddbb6833cbd4df785e'),
    'santa': ('110641_1903175', '234c54a63ba13f1cb615935faf8da08befb0f09b03bb0a6f3377138e5952f6ae'),
    'highfive': ('616211_7726991', 'f2ef97c841ac3f58b262a74b7d124aa055a3ba5c964d2b7f86bef88d6227fb6d'),
    'ball': ('261267_2399519', 'a3528faad72f837bf06a9bc2f52a5a38d0df2fcf6346c2af2f198bd1069a725c'),
    'popper': ('458398_9159316', 'db997e6223024c0986cd396a1ba01bfcee6e45b0a58e85e836749094dc3d2a64'),
    'flag': ('844390_12265799', '3e3b2c9876ef7a815d7a1dbf479c2fa8e2d8831aa0a7ecc612e63eb2468cb3ca'),
    'snowball': ('560962_8919922', 'e62af1351c4f0cea9944bf08fc510b21aefca1b46a4d9075bd477bd25a37c571'),
    'goal': ('189821_623488', '341515cd1e7c5347ea9654060437dea6597357bf67e133c7208e5e1d14c0febe'),
    'ice': ('737896_13973196', '54e53658a5feb0e4667b9f691d82f9cd7055a21230b4a3ab94a51cf12eceebe5'),
    'boil': ('862443_15636277', 'bee8b6aed9e45c42be814de6fc91d1e09682be8747f8ef5529738c72adef84f8'),
    'steam': ('675575_2524442', 'a8b9319eddf3d14cb1215789770f5f81a3a98e6a4681f467418222471a3c983c'),
    'splash': ('637823_612689', 'd16b1702b352d61d29853fe78875254dfa884826feebbf1f5a198b72f64ade8e'),
    'under': ('366159_6725579', '76acb8d49b409871de0fb1530690cbf2bd1c1a9cf37681fcd045f38cef536eb6'),
    'scuba': ('634225_13988658', '70aef272981294475fc7311f3cb4e2fcf9ab7de7a6f7d46397c31444fa218735'),
    'gull': ('479595_2524442', '98b6bc09d122c5e1bc8aa345cb1f328de2fa45bcd23f55efa09041ca1125a5a5'),
    'swan': ('846652_15895934', '9a315e85f6c19a39513e3124d0bac2998f0fa372928b5b16aec12d709b022a36'),
    'rats': ('841571_15895934', 'd880db2ed0911b885e67c0ca899dfe21928d382459c0b363f47115dc4664a81e'),
    'crackle': ('434822_340588', '8321de714b21838685a15c0653c0af15dc1b7b7f0887bbbd3a4ff06ed035e152'),
    'boxes': ('762533_5117035', '4a9b82580864be807d32db06a0ca130354412101b73f7ffe2f07b946d469460e'),
    'toyheli': ('567742_2291385', '8a62ccdadddeca2a0b1253167efae296a18f02c0b4abf6c5b5082c39a9aeb44a'),
    'grumble': ('680092_11924731', '8e5671c31e9ff979369b681a4d90891e1dca0606a6558538f933ea5cc14e9a66'),
    'blow': ('533985_3554998', 'f7f37d6dae4a32cf77204293850621f7e1720f655cca960f5702bf22092aeda5'),
    'hey': ('527740_6652872', '702b5a70275146eb75db7fe1ba0b81f247015ef29e5ebebb31a254f2e8d4e2c1'),
    # Wikimedia turns scripts away: open the address in a browser and save the file as <cache>/field/<name>.mp3
    'moin-m': ('https://upload.wikimedia.org/wikipedia/commons/4/4a/De-moin.ogg', 'a9c416d3e06f3f30e2bf8923d1483af3fc147640d640a333a56d89dfc39d73d9'),
    'moin-k': ('https://upload.wikimedia.org/wikipedia/commons/2/21/De-moin-2026.ogg', '8feb293979bd945a8e07638143b5e1f52e948090ad7f19ab69168914c913677b'),
}


def cut(name, start, sec):
    """A piece of a recording, in stereo."""
    file, want = TAPES[name]
    url = file if '://' in file else f'{CDN}{int(file.split("_")[0]) // 1000}/{file}-hq.mp3'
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
