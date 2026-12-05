pipeline {
    agent any

    parameters {
        string(
            name: 'RELEASE_VERSION',
            defaultValue: '',
            description: 'Optional release tag, for example v1.2.3. Leave empty for CI only.'
        )
        string(
            name: 'GITHUB_REPOSITORY',
            defaultValue: '',
            description: 'GitHub repository in owner/name format, required for releases.'
        )
        text(
            name: 'RELEASE_NOTES',
            defaultValue: '',
            description: 'Release notes to include in the GitHub release.'
        )
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {
        stage('Validate Compose') {
            steps {
                sh 'docker compose -f compose.yml config --quiet'
            }
        }

        stage('Build and test API') {
            steps {
                sh 'make api-test'
            }
        }

        stage('Build images') {
            when {
                expression { params.RELEASE_VERSION.trim().isEmpty() }
            }
            steps {
                sh 'make build'
            }
        }

        stage('Release') {
            when {
                expression { !params.RELEASE_VERSION.trim().isEmpty() }
            }
            steps {
                script {
                    def releaseTag = params.RELEASE_VERSION.trim()
                    def repository = params.GITHUB_REPOSITORY.trim()
                    def releaseNotes = params.RELEASE_NOTES.trim()

                    if (!(releaseTag ==~ /v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/)) {
                        error('RELEASE_VERSION must use a v-prefixed semantic version, such as v1.2.3.')
                    }
                    if (!(repository ==~ /[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/)) {
                        error('GITHUB_REPOSITORY must use owner/name format.')
                    }
                    if (!releaseNotes) {
                        error('RELEASE_NOTES must not be empty for a release.')
                    }

                    def imageBase = "ghcr.io/${repository.toLowerCase()}"
                    def releaseTarget = sh(
                        script: 'git rev-parse HEAD',
                        returnStdout: true
                    ).trim()

                    withEnv([
                        "RELEASE_TAG=${releaseTag}",
                        "RELEASE_REPOSITORY=${repository}",
                        "RELEASE_NOTES=${releaseNotes}",
                        "RELEASE_TARGET=${releaseTarget}",
                        "RELEASE_API_IMAGE=${imageBase}-api",
                        "RELEASE_WEB_IMAGE=${imageBase}-web"
                    ]) {
                        withCredentials([usernamePassword(
                            credentialsId: 'github-package-token',
                            usernameVariable: 'GITHUB_USER',
                            passwordVariable: 'GH_TOKEN'
                        )]) {
                            sh '''
                                set +x
                                set -eu
                                trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

                                printf '%s' "$GH_TOKEN" | docker login ghcr.io \\
                                    --username "$GITHUB_USER" --password-stdin

                                if gh release view "$RELEASE_TAG" \\
                                    --repo "$RELEASE_REPOSITORY" >/dev/null 2>&1; then
                                    echo "GitHub release $RELEASE_TAG already exists." >&2
                                    exit 1
                                fi

                                docker build --pull --tag "$RELEASE_API_IMAGE:$RELEASE_TAG" api
                                docker build --pull --tag "$RELEASE_WEB_IMAGE:$RELEASE_TAG" web
                                docker push "$RELEASE_API_IMAGE:$RELEASE_TAG"
                                docker push "$RELEASE_WEB_IMAGE:$RELEASE_TAG"

                                gh release create "$RELEASE_TAG" \\
                                    --repo "$RELEASE_REPOSITORY" \\
                                    --title "Release $RELEASE_TAG" \\
                                    --notes "$RELEASE_NOTES" \\
                                    --target "$RELEASE_TARGET"
                            '''
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'reports/api-test-report.html', allowEmptyArchive: true
            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'reports',
                reportFiles: 'api-test-report.html',
                reportName: 'API Test Report'
            ])
        }
    }
}
