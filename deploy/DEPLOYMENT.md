# Portfolio deployment on apps-server

Complete steps 1–5 **before merging**. Use an existing administrator session or
the Proxmox console for server commands. Keep public SSH closed. The runner
uses standard OpenSSH over Tailscale, with TCP 22 as its only required path
to apps-server. Keep Tailscale SSH disabled.

## 1. Generate a dedicated key locally

From the reviewed PR checkout on a trusted workstation with GitHub CLI access
to GuerL/qvb-portfolio, choose an unused filename. Never commit the private key.

```sh
umask 077
mkdir -p ~/.ssh
ssh-keygen -t ed25519 -N '' -C github-qvb-portfolio -f ~/.ssh/qvb-actions
ssh-keygen -lf ~/.ssh/qvb-actions.pub
```

Use a trusted admin connection to copy only the public key and reviewed
deployment files. If the workstation uses Tailscale, it needs its own existing
admin access. Otherwise use your normal management path or console.

```sh
admin=guerl@apps-server
stage=$(ssh "$admin" 'mktemp -d') &&
  scp ~/.ssh/qvb-actions.pub deploy/deploy-portfolio compose.yaml compose.production.yaml "$admin:$stage/" &&
  echo "Server staging directory: $stage"
```

## 2. Install the files on Ubuntu

Run as `guerl` with administrative sudo access. Set `stage` to the printed
directory. Check the key fingerprint against step 1. Confirm Bash, sudo,
flock, timeout, curl, Docker and Compose with `!reset` and `--wait` support.
Review any differences before installing the Compose files. Preserve local
settings in the existing `.env`. These commands do not start a container.

```sh
read -r -p 'Server staging directory: ' stage
ssh-keygen -lf "$stage/qvb-actions.pub"
command -v bash sudo flock timeout curl docker
docker compose version
docker network inspect apps-network >/dev/null
cd /docker/qvb-portfolio
diff -u compose.yaml "$stage/compose.yaml"
if test -f compose.production.yaml; then diff -u compose.production.yaml "$stage/compose.production.yaml"; fi
```

After reviewing, install the matching files. The directory, Compose files,
`.env`, script, SSH files and their parent directories must be inaccessible
for writes by `qvb-deploy`. Only trusted administrators and the existing Docker
operator may control Compose inputs. Docker access is privileged.

```sh
sudo install -o root -g root -m 0644 "$stage/compose.yaml" "$stage/compose.production.yaml" /docker/qvb-portfolio/
sudo install -o root -g root -m 0755 "$stage/deploy-portfolio" /usr/local/sbin/deploy-portfolio
sudo install -d -o guerl -g "$(id -gn guerl)" -m 0700 /var/lib/qvb-portfolio
docker compose -f compose.yaml -f compose.production.yaml config --quiet
docker inspect -f '{{.Image}}' qvb-portfolio
curl -fsS http://127.0.0.1:8085/healthz
```

The last two commands establish a baseline for migration. If no container
exists, the first deployment has no rollback target.

## 3. Restrict SSH and sudo

Create this account once. Stop and review permissions if it already exists.
Its locked password and root-controlled home leave only the forced key.
OpenSSH needs a valid command shell to launch the forced command. The key
disables PTYs, forwarding and user startup files. Do not add any other keys,
group grants or authentication paths for this account.

```sh
sudo useradd --system --no-create-home --home-dir /var/lib/qvb-deploy --shell /bin/sh qvb-deploy
sudo passwd -l qvb-deploy
sudo install -d -o root -g root -m 0755 /var/lib/qvb-deploy /var/lib/qvb-deploy/.ssh
printf 'restrict,command="/usr/bin/sudo -n -H -u guerl -- /usr/local/sbin/deploy-portfolio" %s\n' \
  "$(cat "$stage/qvb-actions.pub")" > "$stage/authorized_keys"
sudo install -o root -g root -m 0644 "$stage/authorized_keys" /var/lib/qvb-deploy/.ssh/authorized_keys
printf '%s\n' 'qvb-deploy ALL=(guerl) NOPASSWD: /usr/local/sbin/deploy-portfolio ""' > "$stage/qvb-portfolio"
sudo visudo -cf "$stage/qvb-portfolio" &&
  sudo install -o root -g root -m 0440 "$stage/qvb-portfolio" /etc/sudoers.d/qvb-portfolio
sudo visudo -c
id qvb-deploy
sudo -l -U qvb-deploy
```

The literal `""` in sudoers prohibits arguments, including `--rollback`.
Only one digest line is read from stdin. SSH command text is never evaluated.
No sshd configuration changes are required with standard Ubuntu authorized
keys. Check that existing AllowUsers or other local rules permit this account.
Verify rejection without touching Docker. Expect status 2 and “Invalid digest”.

```sh
printf 'invalid\n' | sudo -u qvb-deploy /usr/bin/sudo -n -H -u guerl -- /usr/local/sbin/deploy-portfolio
echo "$?"
```

## 4. Configure private package pulls

For a public package skip login. For private GHCR, grant the repository
Actions write access under the package's **Manage Actions access** and grant
a dedicated pull account read access. As `guerl`, use a credential helper
where available and enter the pull account's classic token scoped only to
`read:packages` at Docker's hidden prompt. Authorize SSO if required.
Keep this credential on the server only. CI publishes with `GITHUB_TOKEN`.

```sh
sudo -u guerl -H docker login ghcr.io -u YOUR_PULL_ACCOUNT
```

## 5. Verify the host and configure GitHub

Read the actual host public key from the trusted Proxmox console on apps-server.

```sh
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
sudo awk '{print "100.83.154.36", $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub
```

On the workstation paste the entire second output line into the prompt.
Compare the displayed SHA256 fingerprint with the console **before** uploading.
Repeat this verification when rotating the host key.

```sh
read -r -p 'Verified known_hosts line: ' hostline
printf '%s\n' "$hostline" > ~/.ssh/qvb-actions.hosts
ssh-keygen -lf ~/.ssh/qvb-actions.hosts
```

Configure the Tailscale federated identity for GitHub's issuer
`https://token.actions.githubusercontent.com`, the exact subject
`repo:GuerL/qvb-portfolio:ref:refs/heads/main`, and `tag:github-deploy`
with auth key creation permission. Keep the existing TCP 22 policy.
Use its client ID and audience when prompted. Do not configure a GitHub
Environment. Protect main and review changes to workflow files carefully.

```sh
repo=GuerL/qvb-portfolio
gh secret set TS_OAUTH_CLIENT_ID --repo "$repo"
gh secret set TS_AUDIENCE --repo "$repo"
gh secret set DEPLOY_SSH_PRIVATE_KEY --repo "$repo" < ~/.ssh/qvb-actions
gh secret set DEPLOY_SSH_KNOWN_HOSTS --repo "$repo" < ~/.ssh/qvb-actions.hosts
gh secret list --repo "$repo"
```

## 6. First rollout and recovery

Merge only after PR checks pass and setup is complete. Watch **Portfolio
checks** on the main push. The runner sends the promoted digest after
rechecking main. The entrypoint locks the rollout, pulls only the portfolio
image, saves the actual prior image ID under `qvb-portfolio-local:previous`
(even for a local build), and runs Compose with pulls and builds disabled.
Pulls have a 300-second timeout. Each activation allows 120 seconds for
health inside a 180-second command limit, then requires HTTP 200 within
10 seconds. A failed pull leaves the container untouched. A failed activation
attempts local recovery and returns failure. Review the SSH log for the result.
A disconnected runner may leave the outcome unknown. Verify on the server.

```sh
docker inspect -f '{{.Config.Image}} {{.State.Health.Status}}' qvb-portfolio
curl -fsS http://127.0.0.1:8085/healthz
curl -fsS https://qvb.dev/healthz
```

Compare the configured image to the deployment summary. Keep the local
previous tag and required GHCR digests. Avoid a plain Compose up because
the default override follows stable. For manual recovery as `guerl`, use
the same lock and checks without a registry pull.

```sh
/usr/local/sbin/deploy-portfolio --rollback
```

To select an older published digest as `guerl`, copy it from a successful
publication summary and run the following.

```sh
read -r -p 'Full sha256 digest: ' digest
printf '%s\n' "$digest" | /usr/local/sbin/deploy-portfolio
```

Recheck health after recovery. Resolve the cause and rerun failed jobs for
the current main commit or merge a fix. The next eligible deployment replaces
a manual rollback. Reinstall reviewed script or Compose changes explicitly.
