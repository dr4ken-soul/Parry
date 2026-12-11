#!/usr/bin/env bash
# Install QNX SDP 8.0 through the official myQNX headless flow.
# Running this script accepts the QNX installer EULA. Read it before running.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
if [[ -f "$ROOT/.env.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env.local"
  set +a
fi

: "${QNX_SDP_ROOT:=$HOME/qnx800}"
: "${QNX_QSC_PARENT:=$HOME/qnxinstall}"
: "${QNX_QSC_BIN:=$QNX_QSC_PARENT/qnxsoftwarecenter/qnxsoftwarecenter_clt}"
export QNX_SDP_ROOT

missing=()
for name in MYQNX_USER MYQNX_PASSWORD QNX_QSC_INSTALLER_URL; do
  if [[ -z "${!name:-}" ]]; then missing+=("$name"); fi
done
if ((${#missing[@]})); then
  printf 'QNX setup blocked: missing %s\n' "${missing[*]}" >&2
  printf '%s\n' 'Create/deploy a free non-commercial QNX SDP 8.0 licence in myQNX, then put the values in ignored .env.' >&2
  printf '%s\n' 'Copy the authenticated Linux installer URL and its published SHA-256 from https://www.qnx.com/download/group.html?programid=29178' >&2
  exit 2
fi

WORK="${QNX_QSC_WORK:-$HOME/.qnx/parry-setup}"
mkdir -p "$WORK" "$HOME/.qnx"
chmod 700 "$WORK"
LOGIN_RESPONSE="$WORK/login_response.html"
INSTALLER="$WORK/qnx-setup-lin.run"
COOKIES="$HOME/.qnx/myqnxcookies.auth"

# Never use curl -v here: login form fields and authenticated URLs are sensitive.
curl --fail --silent --show-error \
  --cookie-jar "$COOKIES" \
  --form "userlogin=$MYQNX_USER" \
  --form "password=$MYQNX_PASSWORD" \
  -X POST https://www.qnx.com/account/login.html \
  -o "$LOGIN_RESPONSE"

# Optional local installer: when QNX_QSC_INSTALLER_FILE is set, the script uses that
# file instead of downloading from qnx.com (useful when the sandbox network blocks QNX).
if [[ -n "${QNX_QSC_INSTALLER_FILE:-}" ]]; then
  if [[ ! -f "$QNX_QSC_INSTALLER_FILE" ]]; then
    echo "QNX setup blocked: QNX_QSC_INSTALLER_FILE does not exist: $QNX_QSC_INSTALLER_FILE" >&2
    exit 2
  fi
  cp "$QNX_QSC_INSTALLER_FILE" "$INSTALLER"
elif [[ -n "${QNX_QSC_INSTALLER_URL:-}" ]]; then
  curl --fail --silent --show-error --location \
    --cookie "$COOKIES" \
    "$QNX_QSC_INSTALLER_URL" -o "$INSTALLER"
else
  echo 'QNX setup blocked: set QNX_QSC_INSTALLER_FILE (local .run) or QNX_QSC_INSTALLER_URL' >&2
  exit 2
fi
if [[ -n "${QNX_QSC_SHA256:-}" ]]; then
  printf '%s  %s\n' "$QNX_QSC_SHA256" "$INSTALLER" | sha256sum --check -
  printf 'Installer checksum verified against QNX_QSC_SHA256.\n'
elif [[ -n "${QNX_QSC_MD5:-}" ]]; then
  printf '%s  %s\n' "$QNX_QSC_MD5" "$INSTALLER" | md5sum --check -
  printf 'Installer checksum verified against QNX_QSC_MD5 (the value QNX publishes on the download page).\n'
else
  sha256sum "$INSTALLER"
  printf 'No QNX_QSC_SHA256/QNX_QSC_MD5 supplied; recorded the downloaded installer hash above.\n'
fi
chmod 700 "$INSTALLER"

# This command accepts the installer EULA by design, matching QNX's documented CLI flow.
"$INSTALLER" force-override disable-auto-start agree-to-license-terms "$QNX_QSC_PARENT"
test -x "$QNX_QSC_BIN" || { echo "QNX setup blocked: QSC CLI not found at $QNX_QSC_BIN" >&2; exit 2; }

"$QNX_QSC_BIN" -syncLicenseKeys \
  -myqnx.user="$MYQNX_USER" -myqnx.password="$MYQNX_PASSWORD" \
  -activateAll -listLicenseKeys
"$QNX_QSC_BIN" -mirror \
  -myqnx.user="$MYQNX_USER" -myqnx.password="$MYQNX_PASSWORD"
"$QNX_QSC_BIN" -destination "$QNX_SDP_ROOT" \
  -installBaseline com.qnx.qnx800 \
  -myqnx.user="$MYQNX_USER" -myqnx.password="$MYQNX_PASSWORD"

test -f "$QNX_SDP_ROOT/qnxsdp-env.sh" || { echo 'QNX setup blocked: qnxsdp-env.sh missing after install' >&2; exit 2; }
# shellcheck disable=SC1091
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
command -v qcc
make -C "$ROOT/qnx" qnx
printf 'QNX SDP build completed under %s\n' "$QNX_SDP_ROOT"
