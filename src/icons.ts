const shapes:Record<string,string>={
 share:'M9 8H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-4M12 15V2M7.5 6.5 12 2l4.5 4.5',
 spark:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM20 2v5M17.5 4.5h5',
 shield:'M12 2 3 6Q3 19 12 22Q21 19 21 6ZM12 7v10M8 12h8',
 leaf:'M4 18C0 4 14 8 21 2C22 18 12 23 4 18ZM2 22 16 9M10 14l-.2-4',
 cap:'M3 14C-1 14 3 3 12 3S25 14 21 14ZM10 14l-2 6Q12 22 16 20l-2-6M13 7l.6.3M8 10l.6.3M17 10l.6.3',
 acorn:'M4 9Q1 8 4 6Q11 1 19 6Q23 9 20 10ZM5 10Q3 17 11 22Q20 18 19 10M12 4Q12 1 16 1M8 12l-.2 3',
 gem:'M12 2 21 9 12 22 3 9ZM3 9h18M12 2 8 9 12 22 16 9Z',
 bounce:'M2 19 8 5 14 18 22 4M15 5 22 4 23 11',
 star:'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z',
 sword:'M7 14 17 3 22 2 21 7 10 17ZM4 11 13 20M8 16 3 21M2 20l2 2',
 heart:'M12 21C-8 7 6 -2 12 7C18 -2 32 7 12 21Z',
 wind:'M3 8H14C22 8 17 0 14 4M1 12H19C24 12 23 6 21 7M4 16H14C19 16 17 23 13 20',
 coin:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 6 16 12 12 18 8 12Z',
 sound:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
 mute:'M3 9H7L12 4V20L7 15H3ZM16 9l6 6M22 9l-6 6',
 pause:'M7 5H10V19H7ZM14 5H17V19H14Z',
 enter:'M4 12H20M13 5 20 12 13 19',
 shop:'M3 11V21H21V11M1 10 4 4H20L23 10Q20 14 17 10Q14 14 12 10Q9 14 7 10Q4 14 1 10ZM9 21V15H15V21',
 close:'M5 5 19 19M19 5 5 19',
 settings:'M3 7H7M11 7H21M3 17H13M17 17H21M11 7A2.5 2.5 0 1 1 6 7 2.5 2.5 0 1 1 11 7M18 17A2.5 2.5 0 1 1 13 17 2.5 2.5 0 1 1 18 17',
 paw:'M12 11Q15 11 18 17Q20 22 15 21Q12 20 9 21Q4 22 6 17Q9 11 12 11ZM4 10a1.5 2.5 0 1 1 -3 0 1.5 2.5 0 1 1 3 0M10 6a1.7 2.8 0 1 1 -3.4 0 1.7 2.8 0 1 1 3.4 0M17 6a1.7 2.8 0 1 1 -3.4 0 1.7 2.8 0 1 1 3.4 0M23 10a1.5 2.5 0 1 1 -3 0 1.5 2.5 0 1 1 3 0',
 down:'M6 9 12 15 18 9',
}
export function icon(name:string){
 return `<svg class="icon i-${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`
}
export const woods=`<svg class="woods" viewBox="0 0 300 54" fill="currentColor" aria-hidden="true">
<path id="fir" d="M150 0l-10 18 5-2-10 14 7-2-12 15 18-4v8h4v-8l18 4-12-15 7 2-10-14 5 2Z"/>
<use href="#fir" transform="translate(27 12) scale(.65)"/><use href="#fir" transform="translate(77 12) scale(.65)"/>
<use href="#fir" transform="translate(48 22) scale(.39)"/><use href="#fir" transform="translate(135 22) scale(.39)"/>
<path d="M0 39 103 38 83 41ZM300 39 197 38 217 41ZM85 48Q150 39 215 48Q150 44 85 48"/>
<path fill="none" stroke="currentColor" d="M126 23A29 29 0 0 1 174 23"/>
</svg>`
