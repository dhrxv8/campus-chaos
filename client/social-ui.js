import { closet, owns, stations } from './core/community.js'
import { outfitReward } from './core/aura-rewards.js'
import { closest, places } from './core/world.js'
import { dist, EMOTES } from './core/config.js'
import { show, close, btn, escape, $ } from './ui.js'
export function invite(room, party) {
  const url = new URL(location.pathname, location.origin)
  url.searchParams.set('room', room)
  if (party) url.searchParams.set('party', party)
  show(
    party ? 'Party invite' : 'Invite friends',
    '<b>Room ' +
      room +
      '</b><p>' +
      (party
        ? 'Everyone with this private link can enter. Maximum nine guests including you. Leaving ends the party.'
        : 'Have a friend open this link or enter your room code.') +
      '</p><input id="link" readonly value="' +
      escape(url.href) +
      '">' +
      btn('copy', 'Copy link', 'primary'),
  )
}
export function communityMenu(cmd, arg, s, net, send) {
  const p = s.me
  if (cmd === 'social') {
    const hosting = p.id === s.partyHost
    show(
      'Campus life',
      `${btn('scores', 'Leaderboards')}<div class="row">${btn('people', 'People') + btn('invite', 'Invite') + btn('pins', 'Memory Pins')}</div>
  <div class="row">${btn('guide', p.guide ? 'End tour' : 'Be a tour guide') + btn('outfits', 'Wardrobe')}</div>
  ${s.partyHost ? '<div class="tile"><b>Apartment • ' + stations[s.music] + '</b>' + (hosting ? btn('music', 'Change station') + (net.online ? btn('partyInvite', 'Private link') : '') : 'The host controls the music.') + btn('exitParty', hosting ? 'End party' : 'Leave party') + '</div>' : btn('party', 'Host an apartment party')}
  <section class="tile"><b>Plaza board</b><p>${s.prompt}</p>${btn('poll', 'Vote for a landmark')}</section>
  <div class="row">${EMOTES.map((name, i) => btn('emote:' + (i + 1), (i < 7 ? i + 1 + ' ' : '') + name)).join('')}</div>
  <b>Campus Announcements</b>${s.news.map((n) => '<p>' + escape(n) + '</p>').join('') || '<p>Watch this space for flash mobs and free food.</p>'}`,
    )
  } else if (cmd === 'pins') {
    const a = closest(p)
    show(
      'Memory Pins',
      `<p>${dist(a, p) <= 3 && !p.zone ? 'At ' + a.name : 'Walk within three tiles of a landmark to leave a note.'}</p>
  ${dist(a, p) <= 3 && !p.zone ? '<input id="memory" placeholder="My best memory here…" maxlength="84">' + btn('pin', 'Leave note', 'primary') : ''}
  ${s.pins.map((n) => `<div class="tile"><b>${places.find((x) => x.id === n.site).name} · ${escape(n.name)}</b><p>${escape(n.text)}</p><div class="row">${n.author === p.id || p.id === s.host ? btn('pinDelete:' + n.id, 'Delete') : ''}${n.author === p.id ? '' : btn('pinReport:' + n.id, 'Report')}</div></div>`).join('') || '<small>No memories nearby yet.</small>'}`,
    )
  } else if (cmd === 'poll')
    show(
      'Plaza board',
      '<p>' +
        s.prompt +
        '</p><div class="row">' +
        places.map((a) => btn('vote:' + a.id, a.name + ' · ' + (s.votes[a.id] || 0))).join('') +
        '</div>',
    )
  else if (cmd === 'outfits')
    show(
      'Wardrobe · $' + p.cash,
      Object.entries(closet)
        .map(
          ([k, items]) =>
            '<b>' +
            ({ outfit: 'TOP', dye: 'HAIR COLOUR', extra: 'GLASSES AND EARRINGS', pack: 'BACKPACK' }[k] || k.toUpperCase()) +
            '</b><div class="row">' +
            items
              .map((name, i) => {
                const val = k + '-' + i,
                  owned = owns(p.owned, k, i),
                  reward = outfitReward(k, i)
                if (reward && reward.peak > (s.auraProgress?.peak ?? 0))
                  return `<button type="button" disabled>${escape(name)} · ${reward.peak.toLocaleString('en-US')} Aura</button>`
                return btn('dress:' + val, name + (owned ? '' : ' · $45'), p[k] === i ? 'primary' : '')
              })
              .join('') +
            '</div>',
        )
        .join(''),
    )
  else if (cmd === 'partyInvite') invite(net.room, p.zone.slice(6))
  else if (
    [
      'guide',
      'music',
      'party',
      'emote',
      'pin',
      'pinDelete',
      'pinReport',
      'vote',
      'friend',
      'teleport',
      'follow',
      'dress',
      'exitParty',
    ].includes(cmd)
  ) {
    const [key, i] = arg?.split('-') || []
    send(cmd === 'exitParty' ? 'use' : cmd, {
      id: arg,
      site: arg,
      key,
      i: Number(i ?? arg),
      text: $('#memory')?.value,
    })
    close()
  }
}
