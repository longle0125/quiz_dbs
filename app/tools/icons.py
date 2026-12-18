from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
names="""layout-dashboard book-open library-big pencil-line square-terminal clipboard-list
database book-marked bookmark bookmark-check notebook-pen history timer grip-horizontal
settings moon sun life-buoy circle-help search command graduation-cap target chevron-down
rectangle-horizontal diamond type minus move-up-right move circle-small
clock clock-3 list-checks arrow-right arrow-left chevron-right chevron-left panel-left
workflow table-2 code-xml git-fork hard-drive shield-check boxes chart-no-axes-combined
play layers-3 circle-play circle-check circle-x circle-alert info network image
sigma binary calculator brain-circuit lightbulb scan-line file-text circle-dashed
check x menu book book-copy list-filter filter rotate-ccw refresh-cw shuffle send
flag circle-check-big move-right list checks mouse-pointer-click maximize-2 minimize-2
zoom-in zoom-out external-link file-down download upload save trash-2 sticky-note
highlighter list-ordered list-todo pencil eraser undo-2 square pen-tool eye eye-off
database-zap book-open-check chart-column chart-pie badge-check square-check
notebook-tabs folder-open book-text wrench panels-top-left grip-vertical files
scan-eye edit-3 keyboard star code sheet triangle-alert square-arrow-out-up-right
file-pen-line school monitor smartphone file-code-2 folder library check-check
sparkles award trophy brain goal crosshair layout-grid rows-3 circle-gauge
clipboard-check route compass chevrons-right circle-arrow-right calendar-days
circle-dot circle small-square equal text-cursor-input align-left corner-down-left
flame server scroll-text list-tree expand chevrons-left square-pen lightbulb-off
ellipsis package shapes presentation move-up-right book-key notebook-text
chart-bar log-out link-2 git-branch arrow-up-right cloud-off graduation-cap
notebook book-open-text list-restart corner-down-right file-image alarm-clock
pencil-ruler whole-word table-properties monitor-play align-justify cloud-check
chevron-up plus minus move-left languages check-line square-code arrow-down
list-video clipboard-pen text-select history space chevrons-up-down network
drafting-compass parentheses memory-stick blocks book-a file-question ratio copy
step-forward play-circle scan-text scan chart-no-axes-column server-cog laptop
database-backup wand-sparkles codesandbox fullscreen ruler list-collapse circle-off""".split()
result=[]
for name in sorted(set(names)):
    f=root/'.work'/'node_modules'/'lucide-static'/'icons'/(name+'.svg')
    if not f.exists():
        print('absent',name)
        continue
    body=f.read_text().split('>\n',2)[-1].split('</svg>')[0]
    result.append(f'<symbol id="{name}" viewBox="0 0 24 24">'+body+'</symbol>')
(root/'web'/'assets'/'icons.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg">'+''.join(result)+'</svg>', encoding='utf8')
