# ABYSS, family server

    tar xzf abyss-server.tar.gz
    cd abyss-server
    sudo ./install.sh

It prints the address to open. Phones open it, tap **Play together**, and everyone else scans the code on that screen.

- **Just try it, no install:** `node server.js` (needs Node 18 or newer)
- **Logs:** `journalctl -u abyss -f`
- **Firewall:** `sudo ufw allow 8080/tcp`
- **VPN family:** they open the box's VPN address with `:8080`. The code on their screen shows whichever address they used.
- **Settings** in `/etc/systemd/system/abyss.service`: `PORT`, `ROUND` (seconds in a timed round; **Start** in the lobby plays with no timer), `PUBLIC_URL` (a nicer join address). Then `sudo systemctl daemon-reload && sudo systemctl restart abyss`.
- **Update:** unpack the new version and run `install.sh` again. A new `index.html` in `/opt/abyss` is live on the next page load.

Up to 16 players. The town is bigger with 4 or more, and bigger again with 7 or more.
