"""
Type annotations for sts service type definitions.

[Documentation](https://youtype.github.io/boto3_stubs_docs/mypy_boto3_sts/type_defs/)

Copyright 2026 Vlad Emelianov

Usage::

    ```python
    from mypy_boto3_sts.type_defs import PolicyDescriptorTypeTypeDef

    data: PolicyDescriptorTypeTypeDef = ...
    ```
"""

from __future__ import annotations

import sys
from collections.abc import Sequence
from datetime import datetime

from .literals import WebIdentityTokenSubjectModeTypeType, WebIdentityTokenTypeTypeType

if sys.version_info >= (3, 12):
    from typing import NotRequired, TypedDict
else:
    from typing_extensions import NotRequired, TypedDict


__all__ = (
    "AssumeRoleRequestTypeDef",
    "AssumeRoleResponseTypeDef",
    "AssumeRoleWithSAMLRequestTypeDef",
    "AssumeRoleWithSAMLResponseTypeDef",
    "AssumeRoleWithWebIdentityRequestTypeDef",
    "AssumeRoleWithWebIdentityResponseTypeDef",
    "AssumeRootRequestTypeDef",
    "AssumeRootResponseTypeDef",
    "AssumedRoleUserTypeDef",
    "CredentialsTypeDef",
    "DecodeAuthorizationMessageRequestTypeDef",
    "DecodeAuthorizationMessageResponseTypeDef",
    "FederatedUserTypeDef",
    "GetAccessKeyInfoRequestTypeDef",
    "GetAccessKeyInfoResponseTypeDef",
    "GetCallerIdentityResponseTypeDef",
    "GetCertificateRequestTypeDef",
    "GetCertificateResponseTypeDef",
    "GetDelegatedAccessTokenRequestTypeDef",
    "GetDelegatedAccessTokenResponseTypeDef",
    "GetFederationTokenRequestTypeDef",
    "GetFederationTokenResponseTypeDef",
    "GetScopedCredentialsRequestTypeDef",
    "GetScopedCredentialsResponseTypeDef",
    "GetSessionTokenRequestTypeDef",
    "GetSessionTokenResponseTypeDef",
    "GetTrustBundlesRequestTypeDef",
    "GetTrustBundlesResponseTypeDef",
    "GetWebIdentityTokenRequestTypeDef",
    "GetWebIdentityTokenResponseTypeDef",
    "IssueWorkloadIdentityContextRequestTypeDef",
    "IssueWorkloadIdentityContextResponseTypeDef",
    "OriginIdentityTypeDef",
    "PolicyDescriptorTypeTypeDef",
    "ProvidedContextTypeDef",
    "ResponseMetadataTypeDef",
    "ScopedSessionTypeDef",
    "TagTypeDef",
    "TransactionContextTypeDef",
    "TrustBundleEntryTypeDef",
    "TrustedIdentityPropagationContextTypeDef",
)


class PolicyDescriptorTypeTypeDef(TypedDict):
    arn: NotRequired[str]


class ProvidedContextTypeDef(TypedDict):
    ProviderArn: NotRequired[str]
    ContextAssertion: NotRequired[str]


class TagTypeDef(TypedDict):
    Key: str
    Value: str


class AssumedRoleUserTypeDef(TypedDict):
    AssumedRoleId: str
    Arn: str


class CredentialsTypeDef(TypedDict):
    AccessKeyId: str
    SecretAccessKey: str
    SessionToken: str
    Expiration: datetime


class ResponseMetadataTypeDef(TypedDict):
    RequestId: str
    HTTPStatusCode: int
    HTTPHeaders: dict[str, str]
    RetryAttempts: int
    HostId: NotRequired[str]


class DecodeAuthorizationMessageRequestTypeDef(TypedDict):
    EncodedMessage: str


class FederatedUserTypeDef(TypedDict):
    FederatedUserId: str
    Arn: str


class GetAccessKeyInfoRequestTypeDef(TypedDict):
    AccessKeyId: str


class GetCertificateRequestTypeDef(TypedDict):
    CertificateSigningRequest: str
    MaxDurationSeconds: NotRequired[int]


class GetDelegatedAccessTokenRequestTypeDef(TypedDict):
    TradeInToken: str


class GetScopedCredentialsRequestTypeDef(TypedDict):
    Policy: NotRequired[str]
    DurationSeconds: NotRequired[int]
    MinimumSessionTokenSize: NotRequired[int]
    ScopedSessionDescription: NotRequired[str]


class ScopedSessionTypeDef(TypedDict):
    ScopedSessionId: str
    Arn: str


class GetSessionTokenRequestTypeDef(TypedDict):
    DurationSeconds: NotRequired[int]
    SerialNumber: NotRequired[str]
    TokenCode: NotRequired[str]
    MinimumSessionTokenSize: NotRequired[int]


class GetTrustBundlesRequestTypeDef(TypedDict):
    ProviderArn: str


class TrustBundleEntryTypeDef(TypedDict):
    TrustDomain: str
    Bundle: str


class IssueWorkloadIdentityContextRequestTypeDef(TypedDict):
    AttestationDocument: str
    WorkloadIdentityTemplateArn: NotRequired[str]
    TargetRoleArn: NotRequired[str]
    DurationSeconds: NotRequired[int]
    SessionDurationSeconds: NotRequired[int]


class OriginIdentityTypeDef(TypedDict):
    Subject: NotRequired[str]
    SubjectType: NotRequired[str]
    Issuer: NotRequired[str]
    FederatedProviderArn: NotRequired[str]


class TransactionContextTypeDef(TypedDict):
    IdentityProvider: NotRequired[dict[str, str]]


class AssumeRoleWithSAMLRequestTypeDef(TypedDict):
    RoleArn: str
    PrincipalArn: str
    SAMLAssertion: str
    PolicyArns: NotRequired[Sequence[PolicyDescriptorTypeTypeDef]]
    Policy: NotRequired[str]
    DurationSeconds: NotRequired[int]
    MinimumSessionTokenSize: NotRequired[int]


class AssumeRoleWithWebIdentityRequestTypeDef(TypedDict):
    RoleArn: str
    WebIdentityToken: str
    RoleSessionName: NotRequired[str]
    ProviderId: NotRequired[str]
    PolicyArns: NotRequired[Sequence[PolicyDescriptorTypeTypeDef]]
    Policy: NotRequired[str]
    DurationSeconds: NotRequired[int]
    MinimumSessionTokenSize: NotRequired[int]


class AssumeRootRequestTypeDef(TypedDict):
    TargetPrincipal: str
    TaskPolicyArn: PolicyDescriptorTypeTypeDef
    DurationSeconds: NotRequired[int]
    MinimumSessionTokenSize: NotRequired[int]


class AssumeRoleRequestTypeDef(TypedDict):
    RoleArn: str
    RoleSessionName: str
    PolicyArns: NotRequired[Sequence[PolicyDescriptorTypeTypeDef]]
    Policy: NotRequired[str]
    DurationSeconds: NotRequired[int]
    Tags: NotRequired[Sequence[TagTypeDef]]
    TransitiveTagKeys: NotRequired[Sequence[str]]
    ExternalId: NotRequired[str]
    SerialNumber: NotRequired[str]
    TokenCode: NotRequired[str]
    SourceIdentity: NotRequired[str]
    ProvidedContexts: NotRequired[Sequence[ProvidedContextTypeDef]]
    MinimumSessionTokenSize: NotRequired[int]


class GetFederationTokenRequestTypeDef(TypedDict):
    Name: str
    Policy: NotRequired[str]
    PolicyArns: NotRequired[Sequence[PolicyDescriptorTypeTypeDef]]
    DurationSeconds: NotRequired[int]
    Tags: NotRequired[Sequence[TagTypeDef]]
    MinimumSessionTokenSize: NotRequired[int]


class GetWebIdentityTokenRequestTypeDef(TypedDict):
    Audience: Sequence[str]
    SigningAlgorithm: str
    DurationSeconds: NotRequired[int]
    Scope: NotRequired[str]
    SubjectMode: NotRequired[WebIdentityTokenSubjectModeTypeType]
    Tags: NotRequired[Sequence[TagTypeDef]]
    TokenType: NotRequired[WebIdentityTokenTypeTypeType]


class AssumeRoleResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    AssumedRoleUser: AssumedRoleUserTypeDef
    PackedPolicySize: int
    SourceIdentity: str
    SessionTokenUtilization: int
    SessionTokenSize: int
    ResponseMetadata: ResponseMetadataTypeDef


class AssumeRootResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    SourceIdentity: str
    SessionTokenUtilization: int
    SessionTokenSize: int
    ResponseMetadata: ResponseMetadataTypeDef


class DecodeAuthorizationMessageResponseTypeDef(TypedDict):
    DecodedMessage: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccessKeyInfoResponseTypeDef(TypedDict):
    Account: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetCallerIdentityResponseTypeDef(TypedDict):
    UserId: str
    Account: str
    Arn: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetCertificateResponseTypeDef(TypedDict):
    Certificate: str
    CertificateChain: str
    NotBefore: datetime
    NotAfter: datetime
    Subject: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetDelegatedAccessTokenResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    PackedPolicySize: int
    AssumedPrincipal: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetSessionTokenResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    SessionTokenUtilization: int
    SessionTokenSize: int
    ResponseMetadata: ResponseMetadataTypeDef


class GetWebIdentityTokenResponseTypeDef(TypedDict):
    WebIdentityToken: str
    Expiration: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class IssueWorkloadIdentityContextResponseTypeDef(TypedDict):
    ProvidedContext: ProvidedContextTypeDef
    Subject: str
    Audience: str
    Expiration: datetime
    SessionExpiration: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class GetFederationTokenResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    FederatedUser: FederatedUserTypeDef
    PackedPolicySize: int
    SessionTokenUtilization: int
    SessionTokenSize: int
    ResponseMetadata: ResponseMetadataTypeDef


class GetScopedCredentialsResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    SessionInfo: ScopedSessionTypeDef
    SessionTokenUtilization: int
    SessionTokenSize: int
    ScopedPoliciesCount: int
    SourceIdentity: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetTrustBundlesResponseTypeDef(TypedDict):
    TrustBundles: list[TrustBundleEntryTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class TrustedIdentityPropagationContextTypeDef(TypedDict):
    OriginIdentity: NotRequired[OriginIdentityTypeDef]
    TransactionContext: NotRequired[TransactionContextTypeDef]


class AssumeRoleWithSAMLResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    AssumedRoleUser: AssumedRoleUserTypeDef
    PackedPolicySize: int
    Subject: str
    SubjectType: str
    Issuer: str
    Audience: str
    NameQualifier: str
    SourceIdentity: str
    SessionTokenUtilization: int
    SessionTokenSize: int
    TrustedIdentityPropagationContext: TrustedIdentityPropagationContextTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class AssumeRoleWithWebIdentityResponseTypeDef(TypedDict):
    Credentials: CredentialsTypeDef
    SubjectFromWebIdentityToken: str
    AssumedRoleUser: AssumedRoleUserTypeDef
    PackedPolicySize: int
    Provider: str
    Audience: str
    SourceIdentity: str
    SessionTokenUtilization: int
    SessionTokenSize: int
    TrustedIdentityPropagationContext: TrustedIdentityPropagationContextTypeDef
    ResponseMetadata: ResponseMetadataTypeDef
