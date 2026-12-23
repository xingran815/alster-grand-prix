# Who is in the crowd, and what each of them wears. Used by every step of the build.
RB = '/home/user/cc0/Microsoft-Rocketbox'
WORK = '/home/user/people-work'
# coat: puffer | wool | parka | None (keeps the scanned jacket); hem = height of the coat's edge as a share of body height
CAST = [
    ('Female_Adult_01', dict(sex='f', coat='puffer', hem=.47, hat='bobble', scarf=1, gloves=1)),
    ('Female_Adult_03', dict(sex='f', coat='wool', hem=.36, hat='beanie', scarf=1, gloves=1)),
    ('Female_Adult_05', dict(sex='f', coat='parka', hem=.41, hat=None, scarf=1, gloves=1, hood='down')),
    ('Female_Adult_07', dict(sex='f', coat='wool', hem=.33, hat='headband', scarf=0, gloves=1)),
    ('Female_Adult_08', dict(sex='f', coat='parka', hem=.40, hat='bobble', scarf=0, gloves=0, hood='down')),
    ('Female_Adult_14', dict(sex='f', coat='puffer', hem=.36, hat='beanie', scarf=0, gloves=1)),
    ('Business_Female_01', dict(sex='f', coat='wool', hem=.38, hat=None, scarf=1, gloves=1)),
    ('Business_Female_02', dict(sex='f', coat='puffer', hem=.42, hat='beanie', scarf=1, gloves=1)),
    ('Male_Adult_03', dict(sex='m', coat='wool', hem=.38, hat='cap', scarf=1, gloves=1)),
    ('Male_Adult_04', dict(sex='m', coat='puffer', hem=.50, hat=None, scarf=0, gloves=0)),
    ('Male_Adult_05', dict(sex='m', coat='parka', hem=.42, hat='cap', scarf=0, gloves=1, hood='down')),
    ('Male_Adult_09', dict(sex='m', coat='puffer', hem=.49, hat='beanie', scarf=1, gloves=0)),
    ('Male_Adult_12', dict(sex='m', coat='parka', hem=.43, hat='bobble', scarf=1, gloves=1, hood='down')),
    ('Male_Adult_16', dict(sex='m', coat='wool', hem=.40, hat='bobble', scarf=1, gloves=0)),
    ('Male_Adult_17', dict(sex='m', coat=None, hem=0, hat=None, scarf=1, gloves=1)),
    ('Delivery_Male_01', dict(sex='m', coat='parka', hem=.44, hat=None, scarf=0, gloves=1, hood='down')),
    # Runners for the marathon; long sleeves and a number on the chest.
    ('Sports_Male_04', dict(sex='m', run=1)),
    ('Sports_Female_02', dict(sex='f', run=1, hat='headband')),
    ('Sports_Male_03', dict(sex='m', run=1)),
    ('Female_Adult_12', dict(sex='f', run=1)),
]
BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
         'L Clavicle', 'L UpperArm', 'L Forearm', 'L Hand', 'L Finger0', 'L Finger2', 'L Finger21',
         'R Clavicle', 'R UpperArm', 'R Forearm', 'R Hand', 'R Finger0', 'R Finger2', 'R Finger21',
         'L Thigh', 'L Calf', 'L Foot', 'L Toe0', 'R Thigh', 'R Calf', 'R Foot', 'R Toe0']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 9, 11, 3, 13, 14, 15, 16, 16, 18, 0, 20, 21, 22, 0, 24, 25, 26]
# clip name -> (file, first second, last second, loops itself)
CLIPS = ['idle_neutral_01', 'idle_look_around_01', 'idle_breathe_01', 'gestic_talk_neutral_01', 'gestic_talk_relaxed_01', 'gestic_listen_accept_01', 'claphands_01', 'claphands_02', 'cheer_01', 'cheer_02', 'cheer_03', 'cheer_04', 'cheer_05', 'wave_01', 'wave_02',
         'dancing_neutral', 'dancing_cool', 'dancing_silly', 'umbrella_idle_01', 'umbrella_idle_02', 'drink_idle', 'drink_drinking', 'walk_neutral', 'walk_stroll_01', 'run_neutral', 'run_slow_01', 'run_fast_01']
