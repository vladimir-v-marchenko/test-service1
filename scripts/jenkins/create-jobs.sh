#!/usr/bin/env bash

set -euo pipefail

if [[ "${1:-}" == "--help" ]]; then
    printf 'Create or update the project CI, release, and deploy Jenkins jobs.\n'
    printf 'Run after pushing Jenkinsfile.ci, Jenkinsfile, and Jenkinsfile.deploy to SCM.\n'
    exit 0
fi

read -r -p 'Jenkins URL [https://jenkins.ip119.work.gd/]: ' JENKINS_URL
JENKINS_URL="${JENKINS_URL:-https://jenkins.ip119.work.gd/}"
JENKINS_URL="${JENKINS_URL%/}"
read -r -p 'Jenkins username: ' JENKINS_USER
read -r -s -p 'Jenkins API token (input hidden): ' JENKINS_TOKEN
printf '\n'
read -r -p 'SCM clone URL (HTTPS or SSH): ' SCM_URL
read -r -p 'SCM branch [main]: ' SCM_BRANCH
SCM_BRANCH="${SCM_BRANCH:-main}"
read -r -p 'SCM credentials ID (blank for public repositories): ' SCM_CREDENTIALS_ID
read -r -p 'Job name prefix [test-service1]: ' JOB_PREFIX
JOB_PREFIX="${JOB_PREFIX:-test-service1}"

if [[ "$JENKINS_URL" != https://* ]]; then
    printf 'Jenkins URL must use HTTPS.\n' >&2
    exit 1
fi
if [[ ! "$JENKINS_USER" =~ ^[A-Za-z0-9_.@-]+$ ]]; then
    printf 'Jenkins username contains unsupported characters.\n' >&2
    exit 1
fi
if [[ ! "$JENKINS_TOKEN" =~ ^[A-Za-z0-9_-]+$ ]]; then
    printf 'Token must contain only letters, digits, underscores, or hyphens.\n' >&2
    exit 1
fi
if [[ ! "$SCM_URL" =~ ^https://[A-Za-z0-9._~:/@%-]+$ &&
      ! "$SCM_URL" =~ ^git@[A-Za-z0-9.-]+:[A-Za-z0-9._/-]+$ ]]; then
    printf 'SCM URL must be an HTTPS URL or an SSH clone URL.\n' >&2
    exit 1
fi
if [[ ! "$SCM_BRANCH" =~ ^[A-Za-z0-9._/-]+$ || "$SCM_BRANCH" == *..* ]]; then
    printf 'SCM branch contains unsupported characters.\n' >&2
    exit 1
fi
if [[ ! "$SCM_CREDENTIALS_ID" =~ ^[A-Za-z0-9._-]*$ ]]; then
    printf 'SCM credentials ID contains unsupported characters.\n' >&2
    exit 1
fi
if [[ ! "$JOB_PREFIX" =~ ^[A-Za-z0-9._-]+$ ]]; then
    printf 'Job prefix contains unsupported characters.\n' >&2
    exit 1
fi

jenkins_curl() {
    curl --config <(printf 'user = "%s:%s"\n' "$JENKINS_USER" "$JENKINS_TOKEN") "$@"
}

crumb_response="$(jenkins_curl --silent --show-error --write-out $'\n%{http_code}' \
    "$JENKINS_URL/crumbIssuer/api/json")"
crumb_status="${crumb_response##*$'\n'}"
crumb_body="${crumb_response%$'\n'*}"
crumb_header=''

if [[ "$crumb_status" == 200 ]]; then
    crumb_header="$(printf '%s' "$crumb_body" | python3 -c \
        'import json, sys; crumb = json.load(sys.stdin); print("{}:{}".format(crumb["crumbRequestField"], crumb["crumb"]))')"
elif [[ "$crumb_status" != 404 ]]; then
    printf 'Could not obtain a Jenkins CSRF crumb (HTTP %s). Check the URL and credentials.\n' \
        "$crumb_status" >&2
    exit 1
fi

create_or_update_job() {
    local job_name="$1"
    local script_path="$2"
    local description="$3"
    local job_status
    local endpoint
    local response_status
    local request_headers=(-H 'Content-Type: text/xml')

    if [[ -n "$crumb_header" ]]; then
        request_headers+=(-H "$crumb_header")
    fi

    job_status="$(jenkins_curl --silent --show-error --output /dev/null \
        --write-out '%{http_code}' "$JENKINS_URL/job/$job_name/api/json")"

    case "$job_status" in
        200)
            endpoint="$JENKINS_URL/job/$job_name/config.xml"
            ;;
        404)
            endpoint="$JENKINS_URL/createItem?name=$job_name"
            ;;
        *)
            printf 'Could not inspect Jenkins job %s (HTTP %s).\n' \
                "$job_name" "$job_status" >&2
            return 1
            ;;
    esac

    local config_xml
    config_xml="$(cat <<XML
<flow-definition plugin="workflow-job">
  <actions/>
  <description>$description</description>
  <keepDependencies>false</keepDependencies>
  <properties/>
  <definition class="org.jenkinsci.plugins.workflow.cps.CpsScmFlowDefinition" plugin="workflow-cps">
    <scm class="hudson.plugins.git.GitSCM" plugin="git">
      <configVersion>2</configVersion>
      <userRemoteConfigs>
        <hudson.plugins.git.UserRemoteConfig>
          <url>$SCM_URL</url>
          <credentialsId>$SCM_CREDENTIALS_ID</credentialsId>
        </hudson.plugins.git.UserRemoteConfig>
      </userRemoteConfigs>
      <branches>
        <hudson.plugins.git.BranchSpec>
          <name>*/$SCM_BRANCH</name>
        </hudson.plugins.git.BranchSpec>
      </branches>
      <doGenerateSubmoduleConfigurations>false</doGenerateSubmoduleConfigurations>
      <submoduleCfg class="list"/>
      <extensions/>
    </scm>
    <scriptPath>$script_path</scriptPath>
    <lightweight>true</lightweight>
  </definition>
  <disabled>false</disabled>
</flow-definition>
XML
)"

    response_status="$(jenkins_curl --silent --show-error --output /dev/null \
        --write-out '%{http_code}' --request POST \
        "${request_headers[@]}" --data-binary "$config_xml" "$endpoint")"

    case "$response_status" in
        200|201)
            printf 'Configured Jenkins job: %s (%s)\n' "$job_name" "$script_path"
            ;;
        *)
            printf 'Could not configure Jenkins job %s (HTTP %s).\n' \
                "$job_name" "$response_status" >&2
            return 1
            ;;
    esac
}

create_or_update_job "$JOB_PREFIX-ci" Jenkinsfile.ci 'Continuous integration: API tests and image build'
create_or_update_job "$JOB_PREFIX-release" Jenkinsfile 'Manual GHCR and GitHub release pipeline'
create_or_update_job "$JOB_PREFIX-deploy" Jenkinsfile.deploy 'Manual remote Docker Compose deployment'
