"""
Type annotations for iam service type definitions.

[Documentation](https://youtype.github.io/boto3_stubs_docs/mypy_boto3_iam/type_defs/)

Copyright 2026 Vlad Emelianov

Usage::

    ```python
    from mypy_boto3_iam.type_defs import AcceptDelegationRequestRequestTypeDef

    data: AcceptDelegationRequestRequestTypeDef = ...
    ```
"""

from __future__ import annotations

import sys
from collections.abc import Mapping, Sequence
from datetime import datetime
from typing import Union

from .literals import (
    AccessAdvisorUsageGranularityTypeType,
    AssertionEncryptionModeTypeType,
    AssignmentStatusTypeType,
    AttachmentTypeType,
    ContextKeyTypeEnumType,
    DeletionTaskStatusTypeType,
    EncodingTypeType,
    EntityTypeType,
    FeatureTypeType,
    GlobalEndpointTokenVersionType,
    JobStatusTypeType,
    ParameterTypeTypeType,
    PermissionCheckResultTypeType,
    PermissionCheckStatusTypeType,
    PolicyEvaluationDecisionTypeType,
    PolicyIdentifierPolicyTypeType,
    PolicyOwnerEntityTypeType,
    PolicyParameterTypeEnumType,
    PolicyScopeTypeType,
    PolicySourceTypeType,
    PolicyTypeType,
    PolicyUsageTypeType,
    ReportStateTypeType,
    SortKeyTypeType,
    StateTypeType,
    StatusTypeType,
    SummaryKeyTypeType,
    SummaryStateTypeType,
    WorkloadIdentityOutboundSignerStatusTypeType,
    WorkloadIdentityOutboundSignerTypeTypeType,
    WorkloadIdentityProviderSchemeTypeType,
    WorkloadIdentityProviderScopeTypeType,
    WorkloadIdentityResourceScopeTypeType,
)

if sys.version_info >= (3, 12):
    from typing import Literal, NotRequired, TypedDict
else:
    from typing_extensions import Literal, NotRequired, TypedDict


__all__ = (
    "AcceptDelegationRequestRequestTypeDef",
    "AccessDetailTypeDef",
    "AccessKeyLastUsedTypeDef",
    "AccessKeyMetadataTypeDef",
    "AccessKeyTypeDef",
    "AcquireRoleRequestTypeDef",
    "AcquireRoleResponseTypeDef",
    "AddClientIDToOpenIDConnectProviderRequestTypeDef",
    "AddRoleToInstanceProfileRequestInstanceProfileAddRoleTypeDef",
    "AddRoleToInstanceProfileRequestTypeDef",
    "AddUserToGroupRequestGroupAddUserTypeDef",
    "AddUserToGroupRequestTypeDef",
    "AddUserToGroupRequestUserAddGroupTypeDef",
    "AssociateDelegationRequestRequestTypeDef",
    "AttachGroupPolicyRequestGroupAttachPolicyTypeDef",
    "AttachGroupPolicyRequestPolicyAttachGroupTypeDef",
    "AttachGroupPolicyRequestTypeDef",
    "AttachRolePolicyRequestPolicyAttachRoleTypeDef",
    "AttachRolePolicyRequestRoleAttachPolicyTypeDef",
    "AttachRolePolicyRequestTypeDef",
    "AttachUserPolicyRequestPolicyAttachUserTypeDef",
    "AttachUserPolicyRequestTypeDef",
    "AttachUserPolicyRequestUserAttachPolicyTypeDef",
    "AttachedPermissionsBoundaryTypeDef",
    "AttachedPolicyTypeDef",
    "ChangePasswordRequestServiceResourceChangePasswordTypeDef",
    "ChangePasswordRequestTypeDef",
    "ContextEntryTypeDef",
    "ContextProviderKeyDefinitionTypeDef",
    "ContextProviderOutputTypeDef",
    "ContextProviderTypeDef",
    "ContextProviderUnionTypeDef",
    "CreateAccessKeyRequestTypeDef",
    "CreateAccessKeyResponseTypeDef",
    "CreateAccountAliasRequestServiceResourceCreateAccountAliasTypeDef",
    "CreateAccountAliasRequestTypeDef",
    "CreateDelegationRequestRequestTypeDef",
    "CreateDelegationRequestResponseTypeDef",
    "CreateGroupRequestGroupCreateTypeDef",
    "CreateGroupRequestServiceResourceCreateGroupTypeDef",
    "CreateGroupRequestTypeDef",
    "CreateGroupResponseTypeDef",
    "CreateInstanceProfileRequestServiceResourceCreateInstanceProfileTypeDef",
    "CreateInstanceProfileRequestTypeDef",
    "CreateInstanceProfileResponseTypeDef",
    "CreateLoginProfileRequestLoginProfileCreateTypeDef",
    "CreateLoginProfileRequestTypeDef",
    "CreateLoginProfileRequestUserCreateLoginProfileTypeDef",
    "CreateLoginProfileResponseTypeDef",
    "CreateOpenIDConnectProviderRequestTypeDef",
    "CreateOpenIDConnectProviderResponseTypeDef",
    "CreatePolicyRequestServiceResourceCreatePolicyTypeDef",
    "CreatePolicyRequestTypeDef",
    "CreatePolicyResponseTypeDef",
    "CreatePolicyVersionRequestPolicyCreateVersionTypeDef",
    "CreatePolicyVersionRequestTypeDef",
    "CreatePolicyVersionResponseTypeDef",
    "CreateRoleRequestServiceResourceCreateRoleTypeDef",
    "CreateRoleRequestTypeDef",
    "CreateRoleResponseTypeDef",
    "CreateSAMLProviderRequestServiceResourceCreateSamlProviderTypeDef",
    "CreateSAMLProviderRequestTypeDef",
    "CreateSAMLProviderResponseTypeDef",
    "CreateServiceLinkedRoleRequestTypeDef",
    "CreateServiceLinkedRoleResponseTypeDef",
    "CreateServiceSpecificCredentialRequestTypeDef",
    "CreateServiceSpecificCredentialResponseTypeDef",
    "CreateUserRequestServiceResourceCreateUserTypeDef",
    "CreateUserRequestTypeDef",
    "CreateUserRequestUserCreateTypeDef",
    "CreateUserResponseTypeDef",
    "CreateVirtualMFADeviceRequestServiceResourceCreateVirtualMfaDeviceTypeDef",
    "CreateVirtualMFADeviceRequestTypeDef",
    "CreateVirtualMFADeviceResponseTypeDef",
    "CreateWorkloadIdentityProviderOutboundSignerRequestTypeDef",
    "CreateWorkloadIdentityProviderRequestTypeDef",
    "CreateWorkloadIdentityProviderResponseTypeDef",
    "CreateWorkloadIdentityTemplateRequestTypeDef",
    "CreateWorkloadIdentityTemplateResponseTypeDef",
    "DeactivateMFADeviceRequestTypeDef",
    "DelegationPermissionOutputTypeDef",
    "DelegationPermissionTypeDef",
    "DelegationPermissionUnionTypeDef",
    "DelegationRequestTypeDef",
    "DeleteAccessKeyRequestTypeDef",
    "DeleteAccountAliasRequestTypeDef",
    "DeleteGroupPolicyRequestTypeDef",
    "DeleteGroupRequestTypeDef",
    "DeleteInstanceProfileRequestTypeDef",
    "DeleteLoginProfileRequestTypeDef",
    "DeleteOpenIDConnectProviderRequestTypeDef",
    "DeletePolicyRequestTypeDef",
    "DeletePolicyVersionRequestTypeDef",
    "DeleteRolePermissionsBoundaryRequestTypeDef",
    "DeleteRolePolicyRequestTypeDef",
    "DeleteRoleRequestTypeDef",
    "DeleteSAMLProviderRequestTypeDef",
    "DeleteSSHPublicKeyRequestTypeDef",
    "DeleteServerCertificateRequestTypeDef",
    "DeleteServiceLinkedRoleRequestTypeDef",
    "DeleteServiceLinkedRoleResponseTypeDef",
    "DeleteServiceSpecificCredentialRequestTypeDef",
    "DeleteSigningCertificateRequestTypeDef",
    "DeleteUserPermissionsBoundaryRequestTypeDef",
    "DeleteUserPolicyRequestTypeDef",
    "DeleteUserRequestTypeDef",
    "DeleteVirtualMFADeviceRequestTypeDef",
    "DeleteWorkloadIdentityProviderOutboundSignerRequestTypeDef",
    "DeleteWorkloadIdentityProviderOutboundSignerResponseTypeDef",
    "DeleteWorkloadIdentityProviderRequestTypeDef",
    "DeleteWorkloadIdentityProviderResourcePolicyRequestTypeDef",
    "DeleteWorkloadIdentityProviderResponseTypeDef",
    "DeleteWorkloadIdentityTemplateAttestationPolicyRequestTypeDef",
    "DeleteWorkloadIdentityTemplateRequestTypeDef",
    "DeleteWorkloadIdentityTemplateResponseTypeDef",
    "DeletionTaskFailureReasonTypeTypeDef",
    "DetachGroupPolicyRequestGroupDetachPolicyTypeDef",
    "DetachGroupPolicyRequestPolicyDetachGroupTypeDef",
    "DetachGroupPolicyRequestTypeDef",
    "DetachRolePolicyRequestPolicyDetachRoleTypeDef",
    "DetachRolePolicyRequestRoleDetachPolicyTypeDef",
    "DetachRolePolicyRequestTypeDef",
    "DetachUserPolicyRequestPolicyDetachUserTypeDef",
    "DetachUserPolicyRequestTypeDef",
    "DetachUserPolicyRequestUserDetachPolicyTypeDef",
    "DisableOrganizationLevelResourcesResponseTypeDef",
    "DisableOrganizationsRootCredentialsManagementResponseTypeDef",
    "DisableOrganizationsRootSessionsResponseTypeDef",
    "DisableWorkloadIdentityProviderOutboundSignerRequestTypeDef",
    "EmptyResponseMetadataTypeDef",
    "EnableMFADeviceRequestMfaDeviceAssociateTypeDef",
    "EnableMFADeviceRequestTypeDef",
    "EnableMFADeviceRequestUserEnableMfaTypeDef",
    "EnableOrganizationLevelResourcesResponseTypeDef",
    "EnableOrganizationsRootCredentialsManagementResponseTypeDef",
    "EnableOrganizationsRootSessionsResponseTypeDef",
    "EnableOutboundWebIdentityFederationResponseTypeDef",
    "EnableWorkloadIdentityProviderOutboundSignerRequestTypeDef",
    "EntityDetailsTypeDef",
    "EntityInfoTypeDef",
    "ErrorDetailsTypeDef",
    "EvaluationResultTypeDef",
    "GenerateCredentialReportResponseTypeDef",
    "GenerateOrganizationsAccessReportRequestTypeDef",
    "GenerateOrganizationsAccessReportResponseTypeDef",
    "GenerateServiceLastAccessedDetailsRequestTypeDef",
    "GenerateServiceLastAccessedDetailsResponseTypeDef",
    "GetAccessKeyLastUsedRequestTypeDef",
    "GetAccessKeyLastUsedResponseTypeDef",
    "GetAccountAuthorizationDetailsRequestPaginateTypeDef",
    "GetAccountAuthorizationDetailsRequestTypeDef",
    "GetAccountAuthorizationDetailsResponseTypeDef",
    "GetAccountPasswordPolicyResponseTypeDef",
    "GetAccountPropertiesResponseTypeDef",
    "GetAccountSummaryResponseTypeDef",
    "GetContextKeysForCustomPolicyRequestTypeDef",
    "GetContextKeysForPolicyResponseTypeDef",
    "GetContextKeysForPrincipalPolicyRequestTypeDef",
    "GetCredentialReportResponseTypeDef",
    "GetDelegationRequestRequestTypeDef",
    "GetDelegationRequestResponseTypeDef",
    "GetGroupPolicyRequestTypeDef",
    "GetGroupPolicyResponseTypeDef",
    "GetGroupRequestPaginateTypeDef",
    "GetGroupRequestTypeDef",
    "GetGroupResponseTypeDef",
    "GetHumanReadableSummaryRequestTypeDef",
    "GetHumanReadableSummaryResponseTypeDef",
    "GetInstanceProfileRequestTypeDef",
    "GetInstanceProfileRequestWaitTypeDef",
    "GetInstanceProfileResponseTypeDef",
    "GetLoginProfileRequestTypeDef",
    "GetLoginProfileResponseTypeDef",
    "GetMFADeviceRequestTypeDef",
    "GetMFADeviceResponseTypeDef",
    "GetOpenIDConnectProviderRequestTypeDef",
    "GetOpenIDConnectProviderResponseTypeDef",
    "GetOrganizationsAccessReportRequestTypeDef",
    "GetOrganizationsAccessReportResponseTypeDef",
    "GetOutboundWebIdentityFederationInfoResponseTypeDef",
    "GetPolicyRequestTypeDef",
    "GetPolicyRequestWaitTypeDef",
    "GetPolicyResponseTypeDef",
    "GetPolicyVersionRequestTypeDef",
    "GetPolicyVersionResponseTypeDef",
    "GetRolePolicyRequestTypeDef",
    "GetRolePolicyResponseTypeDef",
    "GetRoleRequestTypeDef",
    "GetRoleRequestWaitTypeDef",
    "GetRoleResponseTypeDef",
    "GetRoleTemplateVersionRequestTypeDef",
    "GetRoleTemplateVersionResponseTypeDef",
    "GetSAMLProviderRequestTypeDef",
    "GetSAMLProviderResponseTypeDef",
    "GetSSHPublicKeyRequestTypeDef",
    "GetSSHPublicKeyResponseTypeDef",
    "GetServerCertificateRequestTypeDef",
    "GetServerCertificateResponseTypeDef",
    "GetServiceLastAccessedDetailsRequestTypeDef",
    "GetServiceLastAccessedDetailsResponseTypeDef",
    "GetServiceLastAccessedDetailsWithEntitiesRequestTypeDef",
    "GetServiceLastAccessedDetailsWithEntitiesResponseTypeDef",
    "GetServiceLinkedRoleDeletionStatusRequestTypeDef",
    "GetServiceLinkedRoleDeletionStatusResponseTypeDef",
    "GetUserPolicyRequestTypeDef",
    "GetUserPolicyResponseTypeDef",
    "GetUserRequestTypeDef",
    "GetUserRequestWaitTypeDef",
    "GetUserResponseTypeDef",
    "GetWorkloadIdentityProviderDeletionStatusRequestTypeDef",
    "GetWorkloadIdentityProviderDeletionStatusResponseTypeDef",
    "GetWorkloadIdentityProviderRequestTypeDef",
    "GetWorkloadIdentityProviderResourcePolicyRequestTypeDef",
    "GetWorkloadIdentityProviderResourcePolicyResponseTypeDef",
    "GetWorkloadIdentityProviderResponseTypeDef",
    "GetWorkloadIdentityTemplateAttestationPolicyRequestTypeDef",
    "GetWorkloadIdentityTemplateAttestationPolicyResponseTypeDef",
    "GetWorkloadIdentityTemplateRequestTypeDef",
    "GetWorkloadIdentityTemplateResponseTypeDef",
    "GroupDetailTypeDef",
    "GroupTypeDef",
    "InlinePolicyIdentifierTypeTypeDef",
    "InlinePolicyTypeDef",
    "InstanceProfileTypeDef",
    "ListAccessKeysRequestPaginateTypeDef",
    "ListAccessKeysRequestTypeDef",
    "ListAccessKeysResponseTypeDef",
    "ListAccountAliasesRequestPaginateTypeDef",
    "ListAccountAliasesRequestTypeDef",
    "ListAccountAliasesResponseTypeDef",
    "ListAttachedGroupPoliciesRequestPaginateTypeDef",
    "ListAttachedGroupPoliciesRequestTypeDef",
    "ListAttachedGroupPoliciesResponseTypeDef",
    "ListAttachedRolePoliciesRequestPaginateTypeDef",
    "ListAttachedRolePoliciesRequestTypeDef",
    "ListAttachedRolePoliciesResponseTypeDef",
    "ListAttachedUserPoliciesRequestPaginateTypeDef",
    "ListAttachedUserPoliciesRequestTypeDef",
    "ListAttachedUserPoliciesResponseTypeDef",
    "ListDelegationRequestsRequestTypeDef",
    "ListDelegationRequestsResponseTypeDef",
    "ListEntitiesForPolicyRequestPaginateTypeDef",
    "ListEntitiesForPolicyRequestTypeDef",
    "ListEntitiesForPolicyResponseTypeDef",
    "ListGroupPoliciesRequestPaginateTypeDef",
    "ListGroupPoliciesRequestTypeDef",
    "ListGroupPoliciesResponseTypeDef",
    "ListGroupsForUserRequestPaginateTypeDef",
    "ListGroupsForUserRequestTypeDef",
    "ListGroupsForUserResponseTypeDef",
    "ListGroupsRequestPaginateTypeDef",
    "ListGroupsRequestTypeDef",
    "ListGroupsResponseTypeDef",
    "ListInstanceProfileTagsRequestPaginateTypeDef",
    "ListInstanceProfileTagsRequestTypeDef",
    "ListInstanceProfileTagsResponseTypeDef",
    "ListInstanceProfilesForRoleRequestPaginateTypeDef",
    "ListInstanceProfilesForRoleRequestTypeDef",
    "ListInstanceProfilesForRoleResponseTypeDef",
    "ListInstanceProfilesRequestPaginateTypeDef",
    "ListInstanceProfilesRequestTypeDef",
    "ListInstanceProfilesResponseTypeDef",
    "ListMFADeviceTagsRequestPaginateTypeDef",
    "ListMFADeviceTagsRequestTypeDef",
    "ListMFADeviceTagsResponseTypeDef",
    "ListMFADevicesRequestPaginateTypeDef",
    "ListMFADevicesRequestTypeDef",
    "ListMFADevicesResponseTypeDef",
    "ListOpenIDConnectProviderTagsRequestPaginateTypeDef",
    "ListOpenIDConnectProviderTagsRequestTypeDef",
    "ListOpenIDConnectProviderTagsResponseTypeDef",
    "ListOpenIDConnectProvidersResponseTypeDef",
    "ListOrganizationsFeaturesResponseTypeDef",
    "ListPoliciesGrantingServiceAccessEntryTypeDef",
    "ListPoliciesGrantingServiceAccessRequestTypeDef",
    "ListPoliciesGrantingServiceAccessResponseTypeDef",
    "ListPoliciesRequestPaginateTypeDef",
    "ListPoliciesRequestTypeDef",
    "ListPoliciesResponseTypeDef",
    "ListPolicyTagsRequestPaginateTypeDef",
    "ListPolicyTagsRequestTypeDef",
    "ListPolicyTagsResponseTypeDef",
    "ListPolicyVersionsRequestPaginateTypeDef",
    "ListPolicyVersionsRequestTypeDef",
    "ListPolicyVersionsResponseTypeDef",
    "ListRolePoliciesRequestPaginateTypeDef",
    "ListRolePoliciesRequestTypeDef",
    "ListRolePoliciesResponseTypeDef",
    "ListRoleTagsRequestPaginateTypeDef",
    "ListRoleTagsRequestTypeDef",
    "ListRoleTagsResponseTypeDef",
    "ListRolesRequestPaginateTypeDef",
    "ListRolesRequestTypeDef",
    "ListRolesResponseTypeDef",
    "ListSAMLProviderTagsRequestPaginateTypeDef",
    "ListSAMLProviderTagsRequestTypeDef",
    "ListSAMLProviderTagsResponseTypeDef",
    "ListSAMLProvidersResponseTypeDef",
    "ListSSHPublicKeysRequestPaginateTypeDef",
    "ListSSHPublicKeysRequestTypeDef",
    "ListSSHPublicKeysResponseTypeDef",
    "ListServerCertificateTagsRequestPaginateTypeDef",
    "ListServerCertificateTagsRequestTypeDef",
    "ListServerCertificateTagsResponseTypeDef",
    "ListServerCertificatesRequestPaginateTypeDef",
    "ListServerCertificatesRequestTypeDef",
    "ListServerCertificatesResponseTypeDef",
    "ListServiceSpecificCredentialsRequestTypeDef",
    "ListServiceSpecificCredentialsResponseTypeDef",
    "ListSigningCertificatesRequestPaginateTypeDef",
    "ListSigningCertificatesRequestTypeDef",
    "ListSigningCertificatesResponseTypeDef",
    "ListUserPoliciesRequestPaginateTypeDef",
    "ListUserPoliciesRequestTypeDef",
    "ListUserPoliciesResponseTypeDef",
    "ListUserTagsRequestPaginateTypeDef",
    "ListUserTagsRequestTypeDef",
    "ListUserTagsResponseTypeDef",
    "ListUsersRequestPaginateTypeDef",
    "ListUsersRequestTypeDef",
    "ListUsersResponseTypeDef",
    "ListVirtualMFADevicesRequestPaginateTypeDef",
    "ListVirtualMFADevicesRequestTypeDef",
    "ListVirtualMFADevicesResponseTypeDef",
    "ListWorkloadIdentityProviderOutboundSignersRequestPaginateTypeDef",
    "ListWorkloadIdentityProviderOutboundSignersRequestTypeDef",
    "ListWorkloadIdentityProviderOutboundSignersResponseTypeDef",
    "ListWorkloadIdentityProviderTagsRequestPaginateTypeDef",
    "ListWorkloadIdentityProviderTagsRequestTypeDef",
    "ListWorkloadIdentityProviderTagsResponseTypeDef",
    "ListWorkloadIdentityProvidersRequestPaginateTypeDef",
    "ListWorkloadIdentityProvidersRequestTypeDef",
    "ListWorkloadIdentityProvidersResponseTypeDef",
    "ListWorkloadIdentityTemplateTagsRequestPaginateTypeDef",
    "ListWorkloadIdentityTemplateTagsRequestTypeDef",
    "ListWorkloadIdentityTemplateTagsResponseTypeDef",
    "ListWorkloadIdentityTemplatesRequestPaginateTypeDef",
    "ListWorkloadIdentityTemplatesRequestTypeDef",
    "ListWorkloadIdentityTemplatesResponseTypeDef",
    "LoginProfileTypeDef",
    "MFADeviceTypeDef",
    "ManagedPolicyDetailTypeDef",
    "OpenIDConnectProviderListEntryTypeDef",
    "OrderedOrganizationPolicyTypeTypeDef",
    "OrganizationsDecisionDetailTypeDef",
    "PaginatorConfigTypeDef",
    "ParameterDefinitionTypeDef",
    "PasswordPolicyTypeDef",
    "PermissionsBoundaryDecisionDetailTypeDef",
    "PolicyDetailTypeDef",
    "PolicyDocumentDictTypeDef",
    "PolicyDocumentStatementTypeDef",
    "PolicyDocumentTypeDef",
    "PolicyGrantingServiceAccessTypeDef",
    "PolicyGroupTypeDef",
    "PolicyIdentifierTypeDef",
    "PolicyParameterOutputTypeDef",
    "PolicyParameterTypeDef",
    "PolicyRoleTypeDef",
    "PolicyTypeDef",
    "PolicyUserTypeDef",
    "PolicyVersionTypeDef",
    "PositionTypeDef",
    "PutAccountPropertiesRequestTypeDef",
    "PutGroupPolicyRequestGroupCreatePolicyTypeDef",
    "PutGroupPolicyRequestGroupPolicyPutTypeDef",
    "PutGroupPolicyRequestTypeDef",
    "PutRolePermissionsBoundaryRequestTypeDef",
    "PutRolePolicyRequestRolePolicyPutTypeDef",
    "PutRolePolicyRequestTypeDef",
    "PutUserPermissionsBoundaryRequestTypeDef",
    "PutUserPolicyRequestTypeDef",
    "PutUserPolicyRequestUserCreatePolicyTypeDef",
    "PutUserPolicyRequestUserPolicyPutTypeDef",
    "PutWorkloadIdentityProviderResourcePolicyRequestTypeDef",
    "PutWorkloadIdentityTemplateAttestationPolicyRequestTypeDef",
    "RejectDelegationRequestRequestTypeDef",
    "RemoveClientIDFromOpenIDConnectProviderRequestTypeDef",
    "RemoveRoleFromInstanceProfileRequestInstanceProfileRemoveRoleTypeDef",
    "RemoveRoleFromInstanceProfileRequestTypeDef",
    "RemoveUserFromGroupRequestGroupRemoveUserTypeDef",
    "RemoveUserFromGroupRequestTypeDef",
    "RemoveUserFromGroupRequestUserRemoveGroupTypeDef",
    "ReplacementValueEntryTypeDef",
    "ResetServiceSpecificCredentialRequestTypeDef",
    "ResetServiceSpecificCredentialResponseTypeDef",
    "ResourceSpecificResultTypeDef",
    "ResponseMetadataTypeDef",
    "ResyncMFADeviceRequestMfaDeviceResyncTypeDef",
    "ResyncMFADeviceRequestTypeDef",
    "RoleDetailTypeDef",
    "RoleLastUsedTypeDef",
    "RoleTemplateVersionTypeDef",
    "RoleTypeDef",
    "RoleUsageTypeTypeDef",
    "SAMLKeyHashEntryTypeDef",
    "SAMLPrivateKeyTypeDef",
    "SAMLProviderListEntryTypeDef",
    "SSHPublicKeyMetadataTypeDef",
    "SSHPublicKeyTypeDef",
    "SendDelegationTokenRequestTypeDef",
    "ServerCertificateMetadataTypeDef",
    "ServerCertificateTypeDef",
    "ServiceLastAccessedTypeDef",
    "ServiceSpecificCredentialMetadataTypeDef",
    "ServiceSpecificCredentialTypeDef",
    "SetDefaultPolicyVersionRequestTypeDef",
    "SetSecurityTokenServicePreferencesRequestTypeDef",
    "SigningCertificateTypeDef",
    "SimulateCustomPolicyRequestPaginateTypeDef",
    "SimulateCustomPolicyRequestTypeDef",
    "SimulatePolicyResponseTypeDef",
    "SimulatePrincipalPolicyRequestPaginateTypeDef",
    "SimulatePrincipalPolicyRequestTypeDef",
    "SourceRoleTemplateTypeDef",
    "StatementTypeDef",
    "TagInstanceProfileRequestTypeDef",
    "TagMFADeviceRequestTypeDef",
    "TagOpenIDConnectProviderRequestTypeDef",
    "TagPolicyRequestTypeDef",
    "TagRoleRequestTypeDef",
    "TagSAMLProviderRequestTypeDef",
    "TagServerCertificateRequestTypeDef",
    "TagTemplateTypeDef",
    "TagTypeDef",
    "TagUserRequestTypeDef",
    "TagWorkloadIdentityProviderRequestTypeDef",
    "TagWorkloadIdentityTemplateRequestTypeDef",
    "TrackedActionLastAccessedTypeDef",
    "UntagInstanceProfileRequestTypeDef",
    "UntagMFADeviceRequestTypeDef",
    "UntagOpenIDConnectProviderRequestTypeDef",
    "UntagPolicyRequestTypeDef",
    "UntagRoleRequestTypeDef",
    "UntagSAMLProviderRequestTypeDef",
    "UntagServerCertificateRequestTypeDef",
    "UntagUserRequestTypeDef",
    "UntagWorkloadIdentityProviderRequestTypeDef",
    "UntagWorkloadIdentityTemplateRequestTypeDef",
    "UpdateAccessKeyRequestAccessKeyActivateTypeDef",
    "UpdateAccessKeyRequestAccessKeyDeactivateTypeDef",
    "UpdateAccessKeyRequestAccessKeyPairActivateTypeDef",
    "UpdateAccessKeyRequestAccessKeyPairDeactivateTypeDef",
    "UpdateAccessKeyRequestTypeDef",
    "UpdateAccountPasswordPolicyRequestAccountPasswordPolicyUpdateTypeDef",
    "UpdateAccountPasswordPolicyRequestServiceResourceCreateAccountPasswordPolicyTypeDef",
    "UpdateAccountPasswordPolicyRequestTypeDef",
    "UpdateAssumeRolePolicyRequestAssumeRolePolicyUpdateTypeDef",
    "UpdateAssumeRolePolicyRequestTypeDef",
    "UpdateDelegationRequestRequestTypeDef",
    "UpdateGroupRequestGroupUpdateTypeDef",
    "UpdateGroupRequestTypeDef",
    "UpdateLoginProfileRequestLoginProfileUpdateTypeDef",
    "UpdateLoginProfileRequestTypeDef",
    "UpdateOpenIDConnectProviderRequestTypeDef",
    "UpdateOpenIDConnectProviderThumbprintRequestTypeDef",
    "UpdateRoleDescriptionRequestTypeDef",
    "UpdateRoleDescriptionResponseTypeDef",
    "UpdateRoleRequestTypeDef",
    "UpdateSAMLProviderRequestSamlProviderUpdateTypeDef",
    "UpdateSAMLProviderRequestTypeDef",
    "UpdateSAMLProviderResponseTypeDef",
    "UpdateSSHPublicKeyRequestTypeDef",
    "UpdateServerCertificateRequestServerCertificateUpdateTypeDef",
    "UpdateServerCertificateRequestTypeDef",
    "UpdateServiceSpecificCredentialRequestTypeDef",
    "UpdateSigningCertificateRequestSigningCertificateActivateTypeDef",
    "UpdateSigningCertificateRequestSigningCertificateDeactivateTypeDef",
    "UpdateSigningCertificateRequestTypeDef",
    "UpdateUserRequestTypeDef",
    "UpdateUserRequestUserUpdateTypeDef",
    "UpdateWorkloadIdentityProviderOutboundSignerRequestTypeDef",
    "UploadSSHPublicKeyRequestTypeDef",
    "UploadSSHPublicKeyResponseTypeDef",
    "UploadServerCertificateRequestServiceResourceCreateServerCertificateTypeDef",
    "UploadServerCertificateRequestTypeDef",
    "UploadServerCertificateResponseTypeDef",
    "UploadSigningCertificateRequestServiceResourceCreateSigningCertificateTypeDef",
    "UploadSigningCertificateRequestTypeDef",
    "UploadSigningCertificateResponseTypeDef",
    "UserDetailTypeDef",
    "UserTypeDef",
    "VirtualMFADeviceTypeDef",
    "WaiterConfigTypeDef",
    "WorkloadIdentityJwtOutboundSignerDetailTypeDef",
    "WorkloadIdentityJwtSignerConfigurationTypeDef",
    "WorkloadIdentityOutboundSignerConfigurationTypeDef",
    "WorkloadIdentityOutboundSignerDetailConfigurationTypeDef",
    "WorkloadIdentityOutboundSignerSummaryTypeDef",
    "WorkloadIdentityOutboundSignersTypeDef",
    "WorkloadIdentityPrivateCaTypeDef",
    "WorkloadIdentityProviderListEntryTypeDef",
    "WorkloadIdentityReplacementValueEntryTypeDef",
    "WorkloadIdentityTemplateDefinitionTypeTypeDef",
    "WorkloadIdentityTemplateSummaryTypeDef",
    "WorkloadIdentityX509OutboundSignerDetailTypeDef",
)


class AcceptDelegationRequestRequestTypeDef(TypedDict):
    DelegationRequestId: str


AccessDetailTypeDef = TypedDict(
    "AccessDetailTypeDef",
    {
        "ServiceName": str,
        "ServiceNamespace": str,
        "Region": NotRequired[str],
        "EntityPath": NotRequired[str],
        "LastAuthenticatedTime": NotRequired[datetime],
        "TotalAuthenticatedEntities": NotRequired[int],
    },
)
AccessKeyLastUsedTypeDef = TypedDict(
    "AccessKeyLastUsedTypeDef",
    {
        "ServiceName": str,
        "Region": str,
        "LastUsedDate": NotRequired[datetime],
    },
)


class AccessKeyMetadataTypeDef(TypedDict):
    UserName: NotRequired[str]
    AccessKeyId: NotRequired[str]
    Status: NotRequired[StatusTypeType]
    CreateDate: NotRequired[datetime]


class AccessKeyTypeDef(TypedDict):
    UserName: str
    AccessKeyId: str
    Status: StatusTypeType
    SecretAccessKey: str
    CreateDate: NotRequired[datetime]


class ReplacementValueEntryTypeDef(TypedDict):
    Values: Sequence[str]


class ResponseMetadataTypeDef(TypedDict):
    RequestId: str
    HTTPStatusCode: int
    HTTPHeaders: dict[str, str]
    RetryAttempts: int
    HostId: NotRequired[str]


class AddClientIDToOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    ClientID: str


class AddRoleToInstanceProfileRequestInstanceProfileAddRoleTypeDef(TypedDict):
    RoleName: str


class AddRoleToInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str
    RoleName: str


class AddUserToGroupRequestGroupAddUserTypeDef(TypedDict):
    UserName: str


class AddUserToGroupRequestTypeDef(TypedDict):
    GroupName: str
    UserName: str


class AddUserToGroupRequestUserAddGroupTypeDef(TypedDict):
    GroupName: str


class AssociateDelegationRequestRequestTypeDef(TypedDict):
    DelegationRequestId: str


class AttachGroupPolicyRequestGroupAttachPolicyTypeDef(TypedDict):
    PolicyArn: str


class AttachGroupPolicyRequestPolicyAttachGroupTypeDef(TypedDict):
    GroupName: str


class AttachGroupPolicyRequestTypeDef(TypedDict):
    GroupName: str
    PolicyArn: str


class AttachRolePolicyRequestPolicyAttachRoleTypeDef(TypedDict):
    RoleName: str


class AttachRolePolicyRequestRoleAttachPolicyTypeDef(TypedDict):
    PolicyArn: str


class AttachRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyArn: str


class AttachUserPolicyRequestPolicyAttachUserTypeDef(TypedDict):
    UserName: str


class AttachUserPolicyRequestTypeDef(TypedDict):
    UserName: str
    PolicyArn: str


class AttachUserPolicyRequestUserAttachPolicyTypeDef(TypedDict):
    PolicyArn: str


class AttachedPermissionsBoundaryTypeDef(TypedDict):
    PermissionsBoundaryType: NotRequired[Literal["PermissionsBoundaryPolicy"]]
    PermissionsBoundaryArn: NotRequired[str]


class AttachedPolicyTypeDef(TypedDict):
    PolicyName: NotRequired[str]
    PolicyArn: NotRequired[str]


class ChangePasswordRequestServiceResourceChangePasswordTypeDef(TypedDict):
    OldPassword: str
    NewPassword: str


class ChangePasswordRequestTypeDef(TypedDict):
    OldPassword: str
    NewPassword: str


class ContextEntryTypeDef(TypedDict):
    ContextKeyName: NotRequired[str]
    ContextKeyValues: NotRequired[Sequence[str]]
    ContextKeyType: NotRequired[ContextKeyTypeEnumType]


class ContextProviderKeyDefinitionTypeDef(TypedDict):
    SourceKey: str
    TargetKey: NotRequired[str]


class CreateAccessKeyRequestTypeDef(TypedDict):
    UserName: NotRequired[str]


class CreateAccountAliasRequestServiceResourceCreateAccountAliasTypeDef(TypedDict):
    AccountAlias: str


class CreateAccountAliasRequestTypeDef(TypedDict):
    AccountAlias: str


class CreateGroupRequestGroupCreateTypeDef(TypedDict):
    Path: NotRequired[str]


class CreateGroupRequestServiceResourceCreateGroupTypeDef(TypedDict):
    GroupName: str
    Path: NotRequired[str]


class CreateGroupRequestTypeDef(TypedDict):
    GroupName: str
    Path: NotRequired[str]


class GroupTypeDef(TypedDict):
    Path: str
    GroupName: str
    GroupId: str
    Arn: str
    CreateDate: datetime


class TagTypeDef(TypedDict):
    Key: str
    Value: str


class CreateLoginProfileRequestLoginProfileCreateTypeDef(TypedDict):
    Password: NotRequired[str]
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]


class CreateLoginProfileRequestTypeDef(TypedDict):
    UserName: NotRequired[str]
    Password: NotRequired[str]
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]


class CreateLoginProfileRequestUserCreateLoginProfileTypeDef(TypedDict):
    Password: NotRequired[str]
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]


class LoginProfileTypeDef(TypedDict):
    UserName: str
    CreateDate: datetime
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]


class CreatePolicyVersionRequestPolicyCreateVersionTypeDef(TypedDict):
    PolicyDocument: str
    SetAsDefault: NotRequired[bool]


class CreatePolicyVersionRequestTypeDef(TypedDict):
    PolicyArn: str
    PolicyDocument: str
    SetAsDefault: NotRequired[bool]


class CreateServiceLinkedRoleRequestTypeDef(TypedDict):
    AWSServiceName: str
    Description: NotRequired[str]
    CustomSuffix: NotRequired[str]


CreateServiceSpecificCredentialRequestTypeDef = TypedDict(
    "CreateServiceSpecificCredentialRequestTypeDef",
    {
        "UserName": str,
        "ServiceName": str,
        "CredentialAgeDays": NotRequired[int],
    },
)
ServiceSpecificCredentialTypeDef = TypedDict(
    "ServiceSpecificCredentialTypeDef",
    {
        "CreateDate": datetime,
        "ServiceName": str,
        "ServiceSpecificCredentialId": str,
        "UserName": str,
        "Status": StatusTypeType,
        "ExpirationDate": NotRequired[datetime],
        "ServiceUserName": NotRequired[str],
        "ServicePassword": NotRequired[str],
        "ServiceCredentialAlias": NotRequired[str],
        "ServiceCredentialSecret": NotRequired[str],
    },
)


class DeactivateMFADeviceRequestTypeDef(TypedDict):
    SerialNumber: str
    UserName: NotRequired[str]


PolicyParameterOutputTypeDef = TypedDict(
    "PolicyParameterOutputTypeDef",
    {
        "Name": NotRequired[str],
        "Values": NotRequired[list[str]],
        "Type": NotRequired[PolicyParameterTypeEnumType],
    },
)
PolicyParameterTypeDef = TypedDict(
    "PolicyParameterTypeDef",
    {
        "Name": NotRequired[str],
        "Values": NotRequired[Sequence[str]],
        "Type": NotRequired[PolicyParameterTypeEnumType],
    },
)


class DeleteAccessKeyRequestTypeDef(TypedDict):
    AccessKeyId: str
    UserName: NotRequired[str]


class DeleteAccountAliasRequestTypeDef(TypedDict):
    AccountAlias: str


class DeleteGroupPolicyRequestTypeDef(TypedDict):
    GroupName: str
    PolicyName: str


class DeleteGroupRequestTypeDef(TypedDict):
    GroupName: str


class DeleteInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str


class DeleteLoginProfileRequestTypeDef(TypedDict):
    UserName: NotRequired[str]


class DeleteOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str


class DeletePolicyRequestTypeDef(TypedDict):
    PolicyArn: str


class DeletePolicyVersionRequestTypeDef(TypedDict):
    PolicyArn: str
    VersionId: str


class DeleteRolePermissionsBoundaryRequestTypeDef(TypedDict):
    RoleName: str


class DeleteRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyName: str


class DeleteRoleRequestTypeDef(TypedDict):
    RoleName: str


class DeleteSAMLProviderRequestTypeDef(TypedDict):
    SAMLProviderArn: str


class DeleteSSHPublicKeyRequestTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyId: str


class DeleteServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str


class DeleteServiceLinkedRoleRequestTypeDef(TypedDict):
    RoleName: str


class DeleteServiceSpecificCredentialRequestTypeDef(TypedDict):
    ServiceSpecificCredentialId: str
    UserName: NotRequired[str]


class DeleteSigningCertificateRequestTypeDef(TypedDict):
    CertificateId: str
    UserName: NotRequired[str]


class DeleteUserPermissionsBoundaryRequestTypeDef(TypedDict):
    UserName: str


class DeleteUserPolicyRequestTypeDef(TypedDict):
    UserName: str
    PolicyName: str


class DeleteUserRequestTypeDef(TypedDict):
    UserName: str


class DeleteVirtualMFADeviceRequestTypeDef(TypedDict):
    SerialNumber: str


class DeleteWorkloadIdentityProviderRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str


class DeleteWorkloadIdentityProviderResourcePolicyRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str


class DeleteWorkloadIdentityTemplateAttestationPolicyRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str


class DeleteWorkloadIdentityTemplateRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str


class RoleUsageTypeTypeDef(TypedDict):
    Region: NotRequired[str]
    Resources: NotRequired[list[str]]


class DetachGroupPolicyRequestGroupDetachPolicyTypeDef(TypedDict):
    PolicyArn: str


class DetachGroupPolicyRequestPolicyDetachGroupTypeDef(TypedDict):
    GroupName: str


class DetachGroupPolicyRequestTypeDef(TypedDict):
    GroupName: str
    PolicyArn: str


class DetachRolePolicyRequestPolicyDetachRoleTypeDef(TypedDict):
    RoleName: str


class DetachRolePolicyRequestRoleDetachPolicyTypeDef(TypedDict):
    PolicyArn: str


class DetachRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyArn: str


class DetachUserPolicyRequestPolicyDetachUserTypeDef(TypedDict):
    UserName: str


class DetachUserPolicyRequestTypeDef(TypedDict):
    UserName: str
    PolicyArn: str


class DetachUserPolicyRequestUserDetachPolicyTypeDef(TypedDict):
    PolicyArn: str


class DisableWorkloadIdentityProviderOutboundSignerRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    SignerType: WorkloadIdentityOutboundSignerTypeTypeType


class EnableMFADeviceRequestMfaDeviceAssociateTypeDef(TypedDict):
    AuthenticationCode1: str
    AuthenticationCode2: str


class EnableMFADeviceRequestTypeDef(TypedDict):
    UserName: str
    SerialNumber: str
    AuthenticationCode1: str
    AuthenticationCode2: str


class EnableMFADeviceRequestUserEnableMfaTypeDef(TypedDict):
    SerialNumber: str
    AuthenticationCode1: str
    AuthenticationCode2: str


class EnableWorkloadIdentityProviderOutboundSignerRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    SignerType: WorkloadIdentityOutboundSignerTypeTypeType
    SigningDelayInHours: NotRequired[int]


EntityInfoTypeDef = TypedDict(
    "EntityInfoTypeDef",
    {
        "Arn": str,
        "Name": str,
        "Type": PolicyOwnerEntityTypeType,
        "Id": str,
        "Path": NotRequired[str],
    },
)


class ErrorDetailsTypeDef(TypedDict):
    Message: str
    Code: str


class OrganizationsDecisionDetailTypeDef(TypedDict):
    AllowedByOrganizations: NotRequired[bool]


class PermissionsBoundaryDecisionDetailTypeDef(TypedDict):
    AllowedByPermissionsBoundary: NotRequired[bool]


class GenerateOrganizationsAccessReportRequestTypeDef(TypedDict):
    EntityPath: str
    OrganizationsPolicyId: NotRequired[str]


class GenerateServiceLastAccessedDetailsRequestTypeDef(TypedDict):
    Arn: str
    Granularity: NotRequired[AccessAdvisorUsageGranularityTypeType]


class GetAccessKeyLastUsedRequestTypeDef(TypedDict):
    AccessKeyId: str


class PaginatorConfigTypeDef(TypedDict):
    MaxItems: NotRequired[int]
    PageSize: NotRequired[int]
    StartingToken: NotRequired[str]


class GetAccountAuthorizationDetailsRequestTypeDef(TypedDict):
    Filter: NotRequired[Sequence[EntityTypeType]]
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]


class PasswordPolicyTypeDef(TypedDict):
    MinimumPasswordLength: NotRequired[int]
    RequireSymbols: NotRequired[bool]
    RequireNumbers: NotRequired[bool]
    RequireUppercaseCharacters: NotRequired[bool]
    RequireLowercaseCharacters: NotRequired[bool]
    AllowUsersToChangePassword: NotRequired[bool]
    ExpirePasswords: NotRequired[bool]
    MaxPasswordAge: NotRequired[int]
    PasswordReusePrevention: NotRequired[int]
    HardExpiry: NotRequired[bool]


class GetContextKeysForCustomPolicyRequestTypeDef(TypedDict):
    PolicyInputList: Sequence[str]


class GetContextKeysForPrincipalPolicyRequestTypeDef(TypedDict):
    PolicySourceArn: str
    PolicyInputList: NotRequired[Sequence[str]]


class GetDelegationRequestRequestTypeDef(TypedDict):
    DelegationRequestId: str
    DelegationPermissionCheck: NotRequired[bool]


class GetGroupPolicyRequestTypeDef(TypedDict):
    GroupName: str
    PolicyName: str


class GetGroupRequestTypeDef(TypedDict):
    GroupName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class GetHumanReadableSummaryRequestTypeDef(TypedDict):
    EntityArn: str
    Locale: NotRequired[str]


class GetInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str


class WaiterConfigTypeDef(TypedDict):
    Delay: NotRequired[int]
    MaxAttempts: NotRequired[int]


class GetLoginProfileRequestTypeDef(TypedDict):
    UserName: NotRequired[str]


class GetMFADeviceRequestTypeDef(TypedDict):
    SerialNumber: str
    UserName: NotRequired[str]


class GetOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str


class GetOrganizationsAccessReportRequestTypeDef(TypedDict):
    JobId: str
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]
    SortKey: NotRequired[SortKeyTypeType]


class GetPolicyRequestTypeDef(TypedDict):
    PolicyArn: str


class GetPolicyVersionRequestTypeDef(TypedDict):
    PolicyArn: str
    VersionId: str


class GetRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyName: str


class GetRoleRequestTypeDef(TypedDict):
    RoleName: str


class GetRoleTemplateVersionRequestTypeDef(TypedDict):
    TemplateArn: str
    MinorVersion: NotRequired[int]


class GetSAMLProviderRequestTypeDef(TypedDict):
    SAMLProviderArn: str


class SAMLKeyHashEntryTypeDef(TypedDict):
    IssuerURL: NotRequired[str]
    KeyHashes: NotRequired[list[str]]


class SAMLPrivateKeyTypeDef(TypedDict):
    KeyId: NotRequired[str]
    Timestamp: NotRequired[datetime]


class GetSSHPublicKeyRequestTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyId: str
    Encoding: EncodingTypeType


class SSHPublicKeyTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyId: str
    Fingerprint: str
    SSHPublicKeyBody: str
    Status: StatusTypeType
    UploadDate: NotRequired[datetime]


class GetServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str


class GetServiceLastAccessedDetailsRequestTypeDef(TypedDict):
    JobId: str
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]


class GetServiceLastAccessedDetailsWithEntitiesRequestTypeDef(TypedDict):
    JobId: str
    ServiceNamespace: str
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]


class GetServiceLinkedRoleDeletionStatusRequestTypeDef(TypedDict):
    DeletionTaskId: str


class GetUserPolicyRequestTypeDef(TypedDict):
    UserName: str
    PolicyName: str


class GetUserRequestTypeDef(TypedDict):
    UserName: NotRequired[str]


class GetWorkloadIdentityProviderDeletionStatusRequestTypeDef(TypedDict):
    DeletionTaskId: str


class GetWorkloadIdentityProviderRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str


class GetWorkloadIdentityProviderResourcePolicyRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str


class GetWorkloadIdentityTemplateAttestationPolicyRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str


class GetWorkloadIdentityTemplateRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str


class InlinePolicyIdentifierTypeTypeDef(TypedDict):
    PolicyName: str
    AttachmentType: AttachmentTypeType
    AttachmentName: str


class ListAccessKeysRequestTypeDef(TypedDict):
    UserName: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListAccountAliasesRequestTypeDef(TypedDict):
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListAttachedGroupPoliciesRequestTypeDef(TypedDict):
    GroupName: str
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListAttachedRolePoliciesRequestTypeDef(TypedDict):
    RoleName: str
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListAttachedUserPoliciesRequestTypeDef(TypedDict):
    UserName: str
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListDelegationRequestsRequestTypeDef(TypedDict):
    OwnerId: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListEntitiesForPolicyRequestTypeDef(TypedDict):
    PolicyArn: str
    EntityFilter: NotRequired[EntityTypeType]
    PathPrefix: NotRequired[str]
    PolicyUsageFilter: NotRequired[PolicyUsageTypeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class PolicyGroupTypeDef(TypedDict):
    GroupName: NotRequired[str]
    GroupId: NotRequired[str]


class PolicyRoleTypeDef(TypedDict):
    RoleName: NotRequired[str]
    RoleId: NotRequired[str]


class PolicyUserTypeDef(TypedDict):
    UserName: NotRequired[str]
    UserId: NotRequired[str]


class ListGroupPoliciesRequestTypeDef(TypedDict):
    GroupName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListGroupsForUserRequestTypeDef(TypedDict):
    UserName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListGroupsRequestTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListInstanceProfileTagsRequestTypeDef(TypedDict):
    InstanceProfileName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListInstanceProfilesForRoleRequestTypeDef(TypedDict):
    RoleName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListInstanceProfilesRequestTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListMFADeviceTagsRequestTypeDef(TypedDict):
    SerialNumber: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListMFADevicesRequestTypeDef(TypedDict):
    UserName: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class MFADeviceTypeDef(TypedDict):
    UserName: str
    SerialNumber: str
    EnableDate: datetime


class ListOpenIDConnectProviderTagsRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class OpenIDConnectProviderListEntryTypeDef(TypedDict):
    Arn: NotRequired[str]
    IsTrustedIdentityPropagationEnabled: NotRequired[bool]


class PolicyGrantingServiceAccessTypeDef(TypedDict):
    PolicyName: str
    PolicyType: PolicyTypeType
    PolicyArn: NotRequired[str]
    EntityType: NotRequired[PolicyOwnerEntityTypeType]
    EntityName: NotRequired[str]


class ListPoliciesGrantingServiceAccessRequestTypeDef(TypedDict):
    Arn: str
    ServiceNamespaces: Sequence[str]
    Marker: NotRequired[str]


class ListPoliciesRequestTypeDef(TypedDict):
    Scope: NotRequired[PolicyScopeTypeType]
    OnlyAttached: NotRequired[bool]
    PathPrefix: NotRequired[str]
    PolicyUsageFilter: NotRequired[PolicyUsageTypeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListPolicyTagsRequestTypeDef(TypedDict):
    PolicyArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListPolicyVersionsRequestTypeDef(TypedDict):
    PolicyArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListRolePoliciesRequestTypeDef(TypedDict):
    RoleName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListRoleTagsRequestTypeDef(TypedDict):
    RoleName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListRolesRequestTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListSAMLProviderTagsRequestTypeDef(TypedDict):
    SAMLProviderArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class SAMLProviderListEntryTypeDef(TypedDict):
    Arn: NotRequired[str]
    ValidUntil: NotRequired[datetime]
    CreateDate: NotRequired[datetime]
    IsTrustedIdentityPropagationEnabled: NotRequired[bool]


class ListSSHPublicKeysRequestTypeDef(TypedDict):
    UserName: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class SSHPublicKeyMetadataTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyId: str
    Status: StatusTypeType
    UploadDate: datetime


class ListServerCertificateTagsRequestTypeDef(TypedDict):
    ServerCertificateName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListServerCertificatesRequestTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ServerCertificateMetadataTypeDef(TypedDict):
    Path: str
    ServerCertificateName: str
    ServerCertificateId: str
    Arn: str
    UploadDate: NotRequired[datetime]
    Expiration: NotRequired[datetime]


ListServiceSpecificCredentialsRequestTypeDef = TypedDict(
    "ListServiceSpecificCredentialsRequestTypeDef",
    {
        "UserName": NotRequired[str],
        "ServiceName": NotRequired[str],
        "AllUsers": NotRequired[bool],
        "Marker": NotRequired[str],
        "MaxItems": NotRequired[int],
    },
)
ServiceSpecificCredentialMetadataTypeDef = TypedDict(
    "ServiceSpecificCredentialMetadataTypeDef",
    {
        "UserName": str,
        "Status": StatusTypeType,
        "CreateDate": datetime,
        "ServiceSpecificCredentialId": str,
        "ServiceName": str,
        "ServiceUserName": NotRequired[str],
        "ServiceCredentialAlias": NotRequired[str],
        "ExpirationDate": NotRequired[datetime],
    },
)


class ListSigningCertificatesRequestTypeDef(TypedDict):
    UserName: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class SigningCertificateTypeDef(TypedDict):
    UserName: str
    CertificateId: str
    CertificateBody: str
    Status: StatusTypeType
    UploadDate: NotRequired[datetime]


class ListUserPoliciesRequestTypeDef(TypedDict):
    UserName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListUserTagsRequestTypeDef(TypedDict):
    UserName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListUsersRequestTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListVirtualMFADevicesRequestTypeDef(TypedDict):
    AssignmentStatus: NotRequired[AssignmentStatusTypeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListWorkloadIdentityProviderOutboundSignersRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListWorkloadIdentityProviderTagsRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListWorkloadIdentityProvidersRequestTypeDef(TypedDict):
    ResourceScope: NotRequired[WorkloadIdentityProviderScopeTypeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class WorkloadIdentityProviderListEntryTypeDef(TypedDict):
    Arn: str
    ProviderName: str
    ProviderId: str
    ResourceScope: WorkloadIdentityProviderScopeTypeType
    Scheme: WorkloadIdentityProviderSchemeTypeType
    CreateDate: datetime
    Description: NotRequired[str]
    WorkloadIdentityDomain: NotRequired[str]


class ListWorkloadIdentityTemplateTagsRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListWorkloadIdentityTemplatesRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    ResourceScope: NotRequired[WorkloadIdentityResourceScopeTypeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]
    Filter: NotRequired[str]


class WorkloadIdentityTemplateSummaryTypeDef(TypedDict):
    Name: str
    Arn: str
    WorkloadIdentityProviderArn: str
    ResourceScope: WorkloadIdentityResourceScopeTypeType
    PathPattern: str
    CreateDate: datetime
    Description: NotRequired[str]
    PathPrefix: NotRequired[str]


class OrderedOrganizationPolicyTypeTypeDef(TypedDict):
    ServiceControlPolicyInputList: NotRequired[Sequence[str]]


ParameterDefinitionTypeDef = TypedDict(
    "ParameterDefinitionTypeDef",
    {
        "Name": str,
        "Type": ParameterTypeTypeType,
        "SubType": NotRequired[str],
        "Description": NotRequired[str],
        "IsRequired": NotRequired[bool],
        "DefaultValue": NotRequired[str],
        "Immutable": NotRequired[bool],
    },
)


class PolicyDocumentStatementTypeDef(TypedDict):
    Effect: str
    Resource: str | list[str]
    Sid: str
    Action: str | list[str]


class PositionTypeDef(TypedDict):
    Line: NotRequired[int]
    Column: NotRequired[int]


class PutAccountPropertiesRequestTypeDef(TypedDict):
    Properties: Mapping[str, str]


class PutGroupPolicyRequestGroupCreatePolicyTypeDef(TypedDict):
    PolicyName: str
    PolicyDocument: str


class PutGroupPolicyRequestGroupPolicyPutTypeDef(TypedDict):
    PolicyDocument: str


class PutGroupPolicyRequestTypeDef(TypedDict):
    GroupName: str
    PolicyName: str
    PolicyDocument: str


class PutRolePermissionsBoundaryRequestTypeDef(TypedDict):
    RoleName: str
    PermissionsBoundary: str


class PutRolePolicyRequestRolePolicyPutTypeDef(TypedDict):
    PolicyDocument: str


class PutRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyName: str
    PolicyDocument: str


class PutUserPermissionsBoundaryRequestTypeDef(TypedDict):
    UserName: str
    PermissionsBoundary: str


class PutUserPolicyRequestTypeDef(TypedDict):
    UserName: str
    PolicyName: str
    PolicyDocument: str


class PutUserPolicyRequestUserCreatePolicyTypeDef(TypedDict):
    PolicyName: str
    PolicyDocument: str


class PutUserPolicyRequestUserPolicyPutTypeDef(TypedDict):
    PolicyDocument: str


class PutWorkloadIdentityProviderResourcePolicyRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    PolicyDocument: str


class PutWorkloadIdentityTemplateAttestationPolicyRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    AttestationPolicy: str


class RejectDelegationRequestRequestTypeDef(TypedDict):
    DelegationRequestId: str
    Notes: NotRequired[str]


class RemoveClientIDFromOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    ClientID: str


class RemoveRoleFromInstanceProfileRequestInstanceProfileRemoveRoleTypeDef(TypedDict):
    RoleName: str


class RemoveRoleFromInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str
    RoleName: str


class RemoveUserFromGroupRequestGroupRemoveUserTypeDef(TypedDict):
    UserName: str


class RemoveUserFromGroupRequestTypeDef(TypedDict):
    GroupName: str
    UserName: str


class RemoveUserFromGroupRequestUserRemoveGroupTypeDef(TypedDict):
    GroupName: str


class ResetServiceSpecificCredentialRequestTypeDef(TypedDict):
    ServiceSpecificCredentialId: str
    UserName: NotRequired[str]


class ResyncMFADeviceRequestMfaDeviceResyncTypeDef(TypedDict):
    AuthenticationCode1: str
    AuthenticationCode2: str


class ResyncMFADeviceRequestTypeDef(TypedDict):
    UserName: str
    SerialNumber: str
    AuthenticationCode1: str
    AuthenticationCode2: str


class RoleLastUsedTypeDef(TypedDict):
    LastUsedDate: NotRequired[datetime]
    Region: NotRequired[str]


class TagTemplateTypeDef(TypedDict):
    Key: str
    Value: str


class SourceRoleTemplateTypeDef(TypedDict):
    TemplateArn: str
    TemplateMinorVersion: int


class SendDelegationTokenRequestTypeDef(TypedDict):
    DelegationRequestId: str


class TrackedActionLastAccessedTypeDef(TypedDict):
    ActionName: NotRequired[str]
    LastAccessedEntity: NotRequired[str]
    LastAccessedTime: NotRequired[datetime]
    LastAccessedRegion: NotRequired[str]


class SetDefaultPolicyVersionRequestTypeDef(TypedDict):
    PolicyArn: str
    VersionId: str


class SetSecurityTokenServicePreferencesRequestTypeDef(TypedDict):
    GlobalEndpointTokenVersion: GlobalEndpointTokenVersionType


class UntagInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str
    TagKeys: Sequence[str]


class UntagMFADeviceRequestTypeDef(TypedDict):
    SerialNumber: str
    TagKeys: Sequence[str]


class UntagOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    TagKeys: Sequence[str]


class UntagPolicyRequestTypeDef(TypedDict):
    PolicyArn: str
    TagKeys: Sequence[str]


class UntagRoleRequestTypeDef(TypedDict):
    RoleName: str
    TagKeys: Sequence[str]


class UntagSAMLProviderRequestTypeDef(TypedDict):
    SAMLProviderArn: str
    TagKeys: Sequence[str]


class UntagServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str
    TagKeys: Sequence[str]


class UntagUserRequestTypeDef(TypedDict):
    UserName: str
    TagKeys: Sequence[str]


class UntagWorkloadIdentityProviderRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    TagKeys: Sequence[str]


class UntagWorkloadIdentityTemplateRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    TagKeys: Sequence[str]


class UpdateAccessKeyRequestAccessKeyActivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateAccessKeyRequestAccessKeyDeactivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateAccessKeyRequestAccessKeyPairActivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateAccessKeyRequestAccessKeyPairDeactivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateAccessKeyRequestTypeDef(TypedDict):
    AccessKeyId: str
    Status: StatusTypeType
    UserName: NotRequired[str]


class UpdateAccountPasswordPolicyRequestAccountPasswordPolicyUpdateTypeDef(TypedDict):
    MinimumPasswordLength: NotRequired[int]
    RequireSymbols: NotRequired[bool]
    RequireNumbers: NotRequired[bool]
    RequireUppercaseCharacters: NotRequired[bool]
    RequireLowercaseCharacters: NotRequired[bool]
    AllowUsersToChangePassword: NotRequired[bool]
    MaxPasswordAge: NotRequired[int]
    PasswordReusePrevention: NotRequired[int]
    HardExpiry: NotRequired[bool]


class UpdateAccountPasswordPolicyRequestServiceResourceCreateAccountPasswordPolicyTypeDef(
    TypedDict
):
    MinimumPasswordLength: NotRequired[int]
    RequireSymbols: NotRequired[bool]
    RequireNumbers: NotRequired[bool]
    RequireUppercaseCharacters: NotRequired[bool]
    RequireLowercaseCharacters: NotRequired[bool]
    AllowUsersToChangePassword: NotRequired[bool]
    MaxPasswordAge: NotRequired[int]
    PasswordReusePrevention: NotRequired[int]
    HardExpiry: NotRequired[bool]


class UpdateAccountPasswordPolicyRequestTypeDef(TypedDict):
    MinimumPasswordLength: NotRequired[int]
    RequireSymbols: NotRequired[bool]
    RequireNumbers: NotRequired[bool]
    RequireUppercaseCharacters: NotRequired[bool]
    RequireLowercaseCharacters: NotRequired[bool]
    AllowUsersToChangePassword: NotRequired[bool]
    MaxPasswordAge: NotRequired[int]
    PasswordReusePrevention: NotRequired[int]
    HardExpiry: NotRequired[bool]


class UpdateAssumeRolePolicyRequestAssumeRolePolicyUpdateTypeDef(TypedDict):
    PolicyDocument: str


class UpdateAssumeRolePolicyRequestTypeDef(TypedDict):
    RoleName: str
    PolicyDocument: str


class UpdateDelegationRequestRequestTypeDef(TypedDict):
    DelegationRequestId: str
    Notes: NotRequired[str]


class UpdateGroupRequestGroupUpdateTypeDef(TypedDict):
    NewPath: NotRequired[str]
    NewGroupName: NotRequired[str]


class UpdateGroupRequestTypeDef(TypedDict):
    GroupName: str
    NewPath: NotRequired[str]
    NewGroupName: NotRequired[str]


class UpdateLoginProfileRequestLoginProfileUpdateTypeDef(TypedDict):
    Password: NotRequired[str]
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]
    ResetMaxSigninSessionDuration: NotRequired[bool]


class UpdateLoginProfileRequestTypeDef(TypedDict):
    UserName: str
    Password: NotRequired[str]
    PasswordResetRequired: NotRequired[bool]
    MaxSigninSessionDuration: NotRequired[int]
    ResetMaxSigninSessionDuration: NotRequired[bool]


class UpdateOpenIDConnectProviderThumbprintRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    ThumbprintList: Sequence[str]


class UpdateRoleDescriptionRequestTypeDef(TypedDict):
    RoleName: str
    Description: str


class UpdateRoleRequestTypeDef(TypedDict):
    RoleName: str
    Description: NotRequired[str]
    MaxSessionDuration: NotRequired[int]
    MaxSigninSessionDuration: NotRequired[int]
    ResetMaxSigninSessionDuration: NotRequired[bool]


class UpdateSSHPublicKeyRequestTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyId: str
    Status: StatusTypeType


class UpdateServerCertificateRequestServerCertificateUpdateTypeDef(TypedDict):
    NewPath: NotRequired[str]
    NewServerCertificateName: NotRequired[str]


class UpdateServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str
    NewPath: NotRequired[str]
    NewServerCertificateName: NotRequired[str]


class UpdateServiceSpecificCredentialRequestTypeDef(TypedDict):
    ServiceSpecificCredentialId: str
    Status: StatusTypeType
    UserName: NotRequired[str]


class UpdateSigningCertificateRequestSigningCertificateActivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateSigningCertificateRequestSigningCertificateDeactivateTypeDef(TypedDict):
    Status: NotRequired[StatusTypeType]


class UpdateSigningCertificateRequestTypeDef(TypedDict):
    CertificateId: str
    Status: StatusTypeType
    UserName: NotRequired[str]


class UpdateUserRequestTypeDef(TypedDict):
    UserName: str
    NewPath: NotRequired[str]
    NewUserName: NotRequired[str]


class UpdateUserRequestUserUpdateTypeDef(TypedDict):
    NewPath: NotRequired[str]
    NewUserName: NotRequired[str]


class UploadSSHPublicKeyRequestTypeDef(TypedDict):
    UserName: str
    SSHPublicKeyBody: str


class UploadSigningCertificateRequestServiceResourceCreateSigningCertificateTypeDef(TypedDict):
    CertificateBody: str
    UserName: NotRequired[str]


class UploadSigningCertificateRequestTypeDef(TypedDict):
    CertificateBody: str
    UserName: NotRequired[str]


class WorkloadIdentityJwtSignerConfigurationTypeDef(TypedDict):
    KeyAlgorithm: str


class WorkloadIdentityPrivateCaTypeDef(TypedDict):
    CertificateAuthorityId: str
    AccountId: str


class WorkloadIdentityReplacementValueEntryTypeDef(TypedDict):
    Values: Sequence[str]


class AcquireRoleRequestTypeDef(TypedDict):
    TemplateArn: str
    TemplateMinorVersion: NotRequired[int]
    ReplacementValues: NotRequired[Mapping[str, ReplacementValueEntryTypeDef]]


class CreateAccessKeyResponseTypeDef(TypedDict):
    AccessKey: AccessKeyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateDelegationRequestResponseTypeDef(TypedDict):
    ConsoleDeepLink: str
    DelegationRequestId: str
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteServiceLinkedRoleResponseTypeDef(TypedDict):
    DeletionTaskId: str
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteWorkloadIdentityProviderResponseTypeDef(TypedDict):
    DeletionTaskId: str
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteWorkloadIdentityTemplateResponseTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    Status: Literal["SUCCEEDED"]
    ResponseMetadata: ResponseMetadataTypeDef


class DisableOrganizationLevelResourcesResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class DisableOrganizationsRootCredentialsManagementResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class DisableOrganizationsRootSessionsResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class EmptyResponseMetadataTypeDef(TypedDict):
    ResponseMetadata: ResponseMetadataTypeDef


class EnableOrganizationLevelResourcesResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class EnableOrganizationsRootCredentialsManagementResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class EnableOrganizationsRootSessionsResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class EnableOutboundWebIdentityFederationResponseTypeDef(TypedDict):
    IssuerIdentifier: str
    ResponseMetadata: ResponseMetadataTypeDef


class GenerateCredentialReportResponseTypeDef(TypedDict):
    State: ReportStateTypeType
    Description: str
    ResponseMetadata: ResponseMetadataTypeDef


class GenerateOrganizationsAccessReportResponseTypeDef(TypedDict):
    JobId: str
    ResponseMetadata: ResponseMetadataTypeDef


class GenerateServiceLastAccessedDetailsResponseTypeDef(TypedDict):
    JobId: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccessKeyLastUsedResponseTypeDef(TypedDict):
    UserName: str
    AccessKeyLastUsed: AccessKeyLastUsedTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccountPropertiesResponseTypeDef(TypedDict):
    Properties: dict[str, str]
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccountSummaryResponseTypeDef(TypedDict):
    SummaryMap: dict[SummaryKeyTypeType, int]
    ResponseMetadata: ResponseMetadataTypeDef


class GetContextKeysForPolicyResponseTypeDef(TypedDict):
    ContextKeyNames: list[str]
    ResponseMetadata: ResponseMetadataTypeDef


class GetCredentialReportResponseTypeDef(TypedDict):
    Content: bytes
    ReportFormat: Literal["text/csv"]
    GeneratedTime: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class GetHumanReadableSummaryResponseTypeDef(TypedDict):
    SummaryContent: str
    Locale: str
    SummaryState: SummaryStateTypeType
    ResponseMetadata: ResponseMetadataTypeDef


class GetMFADeviceResponseTypeDef(TypedDict):
    UserName: str
    SerialNumber: str
    EnableDate: datetime
    Certifications: dict[str, str]
    ResponseMetadata: ResponseMetadataTypeDef


class GetOutboundWebIdentityFederationInfoResponseTypeDef(TypedDict):
    IssuerIdentifier: str
    JwtVendingEnabled: bool
    ResponseMetadata: ResponseMetadataTypeDef


class GetWorkloadIdentityProviderDeletionStatusResponseTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    Status: DeletionTaskStatusTypeType
    ResponseMetadata: ResponseMetadataTypeDef


class ListAccessKeysResponseTypeDef(TypedDict):
    AccessKeyMetadata: list[AccessKeyMetadataTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListAccountAliasesResponseTypeDef(TypedDict):
    AccountAliases: list[str]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListGroupPoliciesResponseTypeDef(TypedDict):
    PolicyNames: list[str]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListOrganizationsFeaturesResponseTypeDef(TypedDict):
    OrganizationId: str
    EnabledFeatures: list[FeatureTypeType]
    ResponseMetadata: ResponseMetadataTypeDef


class ListRolePoliciesResponseTypeDef(TypedDict):
    PolicyNames: list[str]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListUserPoliciesResponseTypeDef(TypedDict):
    PolicyNames: list[str]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateSAMLProviderResponseTypeDef(TypedDict):
    SAMLProviderArn: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListAttachedGroupPoliciesResponseTypeDef(TypedDict):
    AttachedPolicies: list[AttachedPolicyTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListAttachedRolePoliciesResponseTypeDef(TypedDict):
    AttachedPolicies: list[AttachedPolicyTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListAttachedUserPoliciesResponseTypeDef(TypedDict):
    AttachedPolicies: list[AttachedPolicyTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ContextProviderOutputTypeDef(TypedDict):
    SubjectSourceKey: str
    KeyDefinitionList: NotRequired[list[ContextProviderKeyDefinitionTypeDef]]
    SubjectTypeValue: NotRequired[str]
    SubjectTypeSourceKey: NotRequired[str]


class ContextProviderTypeDef(TypedDict):
    SubjectSourceKey: str
    KeyDefinitionList: NotRequired[Sequence[ContextProviderKeyDefinitionTypeDef]]
    SubjectTypeValue: NotRequired[str]
    SubjectTypeSourceKey: NotRequired[str]


class CreateGroupResponseTypeDef(TypedDict):
    Group: GroupTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListGroupsForUserResponseTypeDef(TypedDict):
    Groups: list[GroupTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListGroupsResponseTypeDef(TypedDict):
    Groups: list[GroupTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateInstanceProfileRequestServiceResourceCreateInstanceProfileTypeDef(TypedDict):
    InstanceProfileName: str
    Path: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str
    Path: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateOpenIDConnectProviderResponseTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    Tags: list[TagTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class CreatePolicyRequestServiceResourceCreatePolicyTypeDef(TypedDict):
    PolicyName: str
    PolicyDocument: str
    Path: NotRequired[str]
    Description: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreatePolicyRequestTypeDef(TypedDict):
    PolicyName: str
    PolicyDocument: str
    Path: NotRequired[str]
    Description: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateRoleRequestServiceResourceCreateRoleTypeDef(TypedDict):
    RoleName: str
    AssumeRolePolicyDocument: str
    Path: NotRequired[str]
    Description: NotRequired[str]
    MaxSessionDuration: NotRequired[int]
    MaxSigninSessionDuration: NotRequired[int]
    PermissionsBoundary: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateRoleRequestTypeDef(TypedDict):
    RoleName: str
    AssumeRolePolicyDocument: str
    Path: NotRequired[str]
    Description: NotRequired[str]
    MaxSessionDuration: NotRequired[int]
    MaxSigninSessionDuration: NotRequired[int]
    PermissionsBoundary: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateSAMLProviderResponseTypeDef(TypedDict):
    SAMLProviderArn: str
    Tags: list[TagTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class CreateUserRequestServiceResourceCreateUserTypeDef(TypedDict):
    UserName: str
    Path: NotRequired[str]
    PermissionsBoundary: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateUserRequestTypeDef(TypedDict):
    UserName: str
    Path: NotRequired[str]
    PermissionsBoundary: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateUserRequestUserCreateTypeDef(TypedDict):
    Path: NotRequired[str]
    PermissionsBoundary: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateVirtualMFADeviceRequestServiceResourceCreateVirtualMfaDeviceTypeDef(TypedDict):
    VirtualMFADeviceName: str
    Path: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateVirtualMFADeviceRequestTypeDef(TypedDict):
    VirtualMFADeviceName: str
    Path: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class CreateWorkloadIdentityProviderRequestTypeDef(TypedDict):
    ProviderName: str
    Scheme: WorkloadIdentityProviderSchemeTypeType
    Description: NotRequired[str]
    WorkloadIdentityDomain: NotRequired[str]
    ResourceScope: NotRequired[WorkloadIdentityProviderScopeTypeType]
    Tags: NotRequired[Sequence[TagTypeDef]]


class GetWorkloadIdentityTemplateResponseTypeDef(TypedDict):
    Name: str
    TemplateId: str
    Description: str
    ResourceScope: WorkloadIdentityResourceScopeTypeType
    Arn: str
    WorkloadIdentityProviderArn: str
    PathPrefix: str
    PathPattern: str
    Tags: list[TagTypeDef]
    CreateDate: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class ListInstanceProfileTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListMFADeviceTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListOpenIDConnectProviderTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListPolicyTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListRoleTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListSAMLProviderTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListServerCertificateTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListUserTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListWorkloadIdentityProviderTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListWorkloadIdentityTemplateTagsResponseTypeDef(TypedDict):
    Tags: list[TagTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class PolicyTypeDef(TypedDict):
    PolicyName: NotRequired[str]
    PolicyId: NotRequired[str]
    Arn: NotRequired[str]
    Path: NotRequired[str]
    DefaultVersionId: NotRequired[str]
    AttachmentCount: NotRequired[int]
    PermissionsBoundaryUsageCount: NotRequired[int]
    IsAttachable: NotRequired[bool]
    Description: NotRequired[str]
    CreateDate: NotRequired[datetime]
    UpdateDate: NotRequired[datetime]
    Tags: NotRequired[list[TagTypeDef]]


class TagInstanceProfileRequestTypeDef(TypedDict):
    InstanceProfileName: str
    Tags: Sequence[TagTypeDef]


class TagMFADeviceRequestTypeDef(TypedDict):
    SerialNumber: str
    Tags: Sequence[TagTypeDef]


class TagOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    Tags: Sequence[TagTypeDef]


class TagPolicyRequestTypeDef(TypedDict):
    PolicyArn: str
    Tags: Sequence[TagTypeDef]


class TagRoleRequestTypeDef(TypedDict):
    RoleName: str
    Tags: Sequence[TagTypeDef]


class TagSAMLProviderRequestTypeDef(TypedDict):
    SAMLProviderArn: str
    Tags: Sequence[TagTypeDef]


class TagServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str
    Tags: Sequence[TagTypeDef]


class TagUserRequestTypeDef(TypedDict):
    UserName: str
    Tags: Sequence[TagTypeDef]


class TagWorkloadIdentityProviderRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    Tags: Sequence[TagTypeDef]


class TagWorkloadIdentityTemplateRequestTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    Tags: Sequence[TagTypeDef]


class UploadServerCertificateRequestServiceResourceCreateServerCertificateTypeDef(TypedDict):
    ServerCertificateName: str
    CertificateBody: str
    PrivateKey: str
    Path: NotRequired[str]
    CertificateChain: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class UploadServerCertificateRequestTypeDef(TypedDict):
    ServerCertificateName: str
    CertificateBody: str
    PrivateKey: str
    Path: NotRequired[str]
    CertificateChain: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]


class UserTypeDef(TypedDict):
    Path: str
    UserName: str
    UserId: str
    Arn: str
    CreateDate: datetime
    PasswordLastUsed: NotRequired[datetime]
    PermissionsBoundary: NotRequired[AttachedPermissionsBoundaryTypeDef]
    Tags: NotRequired[list[TagTypeDef]]


class CreateLoginProfileResponseTypeDef(TypedDict):
    LoginProfile: LoginProfileTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetLoginProfileResponseTypeDef(TypedDict):
    LoginProfile: LoginProfileTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateServiceSpecificCredentialResponseTypeDef(TypedDict):
    ServiceSpecificCredential: ServiceSpecificCredentialTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ResetServiceSpecificCredentialResponseTypeDef(TypedDict):
    ServiceSpecificCredential: ServiceSpecificCredentialTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class DelegationPermissionOutputTypeDef(TypedDict):
    PolicyTemplateArn: NotRequired[str]
    Parameters: NotRequired[list[PolicyParameterOutputTypeDef]]


class DelegationPermissionTypeDef(TypedDict):
    PolicyTemplateArn: NotRequired[str]
    Parameters: NotRequired[Sequence[PolicyParameterTypeDef]]


class DeletionTaskFailureReasonTypeTypeDef(TypedDict):
    Reason: NotRequired[str]
    RoleUsageList: NotRequired[list[RoleUsageTypeTypeDef]]


class EntityDetailsTypeDef(TypedDict):
    EntityInfo: EntityInfoTypeDef
    LastAuthenticated: NotRequired[datetime]


class GetOrganizationsAccessReportResponseTypeDef(TypedDict):
    JobStatus: JobStatusTypeType
    JobCreationDate: datetime
    JobCompletionDate: datetime
    NumberOfServicesAccessible: int
    NumberOfServicesNotAccessed: int
    AccessDetails: list[AccessDetailTypeDef]
    IsTruncated: bool
    Marker: str
    ErrorDetails: ErrorDetailsTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccountAuthorizationDetailsRequestPaginateTypeDef(TypedDict):
    Filter: NotRequired[Sequence[EntityTypeType]]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class GetGroupRequestPaginateTypeDef(TypedDict):
    GroupName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAccessKeysRequestPaginateTypeDef(TypedDict):
    UserName: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAccountAliasesRequestPaginateTypeDef(TypedDict):
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAttachedGroupPoliciesRequestPaginateTypeDef(TypedDict):
    GroupName: str
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAttachedRolePoliciesRequestPaginateTypeDef(TypedDict):
    RoleName: str
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAttachedUserPoliciesRequestPaginateTypeDef(TypedDict):
    UserName: str
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListEntitiesForPolicyRequestPaginateTypeDef(TypedDict):
    PolicyArn: str
    EntityFilter: NotRequired[EntityTypeType]
    PathPrefix: NotRequired[str]
    PolicyUsageFilter: NotRequired[PolicyUsageTypeType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListGroupPoliciesRequestPaginateTypeDef(TypedDict):
    GroupName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListGroupsForUserRequestPaginateTypeDef(TypedDict):
    UserName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListGroupsRequestPaginateTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListInstanceProfileTagsRequestPaginateTypeDef(TypedDict):
    InstanceProfileName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListInstanceProfilesForRoleRequestPaginateTypeDef(TypedDict):
    RoleName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListInstanceProfilesRequestPaginateTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListMFADeviceTagsRequestPaginateTypeDef(TypedDict):
    SerialNumber: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListMFADevicesRequestPaginateTypeDef(TypedDict):
    UserName: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListOpenIDConnectProviderTagsRequestPaginateTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListPoliciesRequestPaginateTypeDef(TypedDict):
    Scope: NotRequired[PolicyScopeTypeType]
    OnlyAttached: NotRequired[bool]
    PathPrefix: NotRequired[str]
    PolicyUsageFilter: NotRequired[PolicyUsageTypeType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListPolicyTagsRequestPaginateTypeDef(TypedDict):
    PolicyArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListPolicyVersionsRequestPaginateTypeDef(TypedDict):
    PolicyArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListRolePoliciesRequestPaginateTypeDef(TypedDict):
    RoleName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListRoleTagsRequestPaginateTypeDef(TypedDict):
    RoleName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListRolesRequestPaginateTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListSAMLProviderTagsRequestPaginateTypeDef(TypedDict):
    SAMLProviderArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListSSHPublicKeysRequestPaginateTypeDef(TypedDict):
    UserName: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListServerCertificateTagsRequestPaginateTypeDef(TypedDict):
    ServerCertificateName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListServerCertificatesRequestPaginateTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListSigningCertificatesRequestPaginateTypeDef(TypedDict):
    UserName: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListUserPoliciesRequestPaginateTypeDef(TypedDict):
    UserName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListUserTagsRequestPaginateTypeDef(TypedDict):
    UserName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListUsersRequestPaginateTypeDef(TypedDict):
    PathPrefix: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListVirtualMFADevicesRequestPaginateTypeDef(TypedDict):
    AssignmentStatus: NotRequired[AssignmentStatusTypeType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListWorkloadIdentityProviderOutboundSignersRequestPaginateTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListWorkloadIdentityProviderTagsRequestPaginateTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListWorkloadIdentityProvidersRequestPaginateTypeDef(TypedDict):
    ResourceScope: NotRequired[WorkloadIdentityProviderScopeTypeType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListWorkloadIdentityTemplateTagsRequestPaginateTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListWorkloadIdentityTemplatesRequestPaginateTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    ResourceScope: NotRequired[WorkloadIdentityResourceScopeTypeType]
    Filter: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class GetAccountPasswordPolicyResponseTypeDef(TypedDict):
    PasswordPolicy: PasswordPolicyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetInstanceProfileRequestWaitTypeDef(TypedDict):
    InstanceProfileName: str
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetPolicyRequestWaitTypeDef(TypedDict):
    PolicyArn: str
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetRoleRequestWaitTypeDef(TypedDict):
    RoleName: str
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetUserRequestWaitTypeDef(TypedDict):
    UserName: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetSSHPublicKeyResponseTypeDef(TypedDict):
    SSHPublicKey: SSHPublicKeyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class UploadSSHPublicKeyResponseTypeDef(TypedDict):
    SSHPublicKey: SSHPublicKeyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class PolicyIdentifierTypeDef(TypedDict):
    PolicyType: NotRequired[PolicyIdentifierPolicyTypeType]
    PolicyArn: NotRequired[str]
    InlinePolicyIdentifier: NotRequired[InlinePolicyIdentifierTypeTypeDef]


class ListEntitiesForPolicyResponseTypeDef(TypedDict):
    PolicyGroups: list[PolicyGroupTypeDef]
    PolicyUsers: list[PolicyUserTypeDef]
    PolicyRoles: list[PolicyRoleTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListMFADevicesResponseTypeDef(TypedDict):
    MFADevices: list[MFADeviceTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListOpenIDConnectProvidersResponseTypeDef(TypedDict):
    OpenIDConnectProviderList: list[OpenIDConnectProviderListEntryTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class ListPoliciesGrantingServiceAccessEntryTypeDef(TypedDict):
    ServiceNamespace: NotRequired[str]
    Policies: NotRequired[list[PolicyGrantingServiceAccessTypeDef]]


class ListSAMLProvidersResponseTypeDef(TypedDict):
    SAMLProviderList: list[SAMLProviderListEntryTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class ListSSHPublicKeysResponseTypeDef(TypedDict):
    SSHPublicKeys: list[SSHPublicKeyMetadataTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListServerCertificatesResponseTypeDef(TypedDict):
    ServerCertificateMetadataList: list[ServerCertificateMetadataTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ServerCertificateTypeDef(TypedDict):
    ServerCertificateMetadata: ServerCertificateMetadataTypeDef
    CertificateBody: str
    CertificateChain: NotRequired[str]
    Tags: NotRequired[list[TagTypeDef]]


class UploadServerCertificateResponseTypeDef(TypedDict):
    ServerCertificateMetadata: ServerCertificateMetadataTypeDef
    Tags: list[TagTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class ListServiceSpecificCredentialsResponseTypeDef(TypedDict):
    ServiceSpecificCredentials: list[ServiceSpecificCredentialMetadataTypeDef]
    Marker: str
    IsTruncated: bool
    ResponseMetadata: ResponseMetadataTypeDef


class ListSigningCertificatesResponseTypeDef(TypedDict):
    Certificates: list[SigningCertificateTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class UploadSigningCertificateResponseTypeDef(TypedDict):
    Certificate: SigningCertificateTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListWorkloadIdentityProvidersResponseTypeDef(TypedDict):
    WorkloadIdentityProviders: list[WorkloadIdentityProviderListEntryTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListWorkloadIdentityTemplatesResponseTypeDef(TypedDict):
    WorkloadIdentityTemplates: list[WorkloadIdentityTemplateSummaryTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class SimulateCustomPolicyRequestPaginateTypeDef(TypedDict):
    PolicyInputList: Sequence[str]
    ActionNames: Sequence[str]
    PermissionsBoundaryPolicyInputList: NotRequired[Sequence[str]]
    OrderedOrganizationPolicyInputList: NotRequired[Sequence[OrderedOrganizationPolicyTypeTypeDef]]
    ResourceArns: NotRequired[Sequence[str]]
    ResourcePolicy: NotRequired[str]
    ResourceOwner: NotRequired[str]
    CallerArn: NotRequired[str]
    ContextEntries: NotRequired[Sequence[ContextEntryTypeDef]]
    ResourceHandlingOption: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class SimulateCustomPolicyRequestTypeDef(TypedDict):
    PolicyInputList: Sequence[str]
    ActionNames: Sequence[str]
    PermissionsBoundaryPolicyInputList: NotRequired[Sequence[str]]
    OrderedOrganizationPolicyInputList: NotRequired[Sequence[OrderedOrganizationPolicyTypeTypeDef]]
    ResourceArns: NotRequired[Sequence[str]]
    ResourcePolicy: NotRequired[str]
    ResourceOwner: NotRequired[str]
    CallerArn: NotRequired[str]
    ContextEntries: NotRequired[Sequence[ContextEntryTypeDef]]
    ResourceHandlingOption: NotRequired[str]
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]


class PolicyDocumentDictTypeDef(TypedDict):
    Version: str
    Statement: list[PolicyDocumentStatementTypeDef]


class StatementTypeDef(TypedDict):
    SourcePolicyId: NotRequired[str]
    SourcePolicyType: NotRequired[PolicySourceTypeType]
    StartPosition: NotRequired[PositionTypeDef]
    EndPosition: NotRequired[PositionTypeDef]


ServiceLastAccessedTypeDef = TypedDict(
    "ServiceLastAccessedTypeDef",
    {
        "ServiceName": str,
        "ServiceNamespace": str,
        "LastAuthenticated": NotRequired[datetime],
        "LastAuthenticatedEntity": NotRequired[str],
        "LastAuthenticatedRegion": NotRequired[str],
        "TotalAuthenticatedEntities": NotRequired[int],
        "TrackedActionsLastAccessed": NotRequired[list[TrackedActionLastAccessedTypeDef]],
    },
)


class WorkloadIdentityJwtOutboundSignerDetailTypeDef(TypedDict):
    SigningAlgorithm: NotRequired[str]
    Configuration: NotRequired[WorkloadIdentityJwtSignerConfigurationTypeDef]
    StartSigningTime: NotRequired[datetime]


class WorkloadIdentityOutboundSignerConfigurationTypeDef(TypedDict):
    X509: NotRequired[WorkloadIdentityPrivateCaTypeDef]


class WorkloadIdentityOutboundSignerDetailConfigurationTypeDef(TypedDict):
    X509: NotRequired[WorkloadIdentityPrivateCaTypeDef]
    Jwt: NotRequired[WorkloadIdentityJwtSignerConfigurationTypeDef]


class WorkloadIdentityX509OutboundSignerDetailTypeDef(TypedDict):
    Configuration: NotRequired[WorkloadIdentityPrivateCaTypeDef]
    Status: NotRequired[WorkloadIdentityOutboundSignerStatusTypeType]
    StartSigningTime: NotRequired[datetime]
    EndSigningTime: NotRequired[datetime]
    DiscoveryExpirationTime: NotRequired[datetime]


class WorkloadIdentityTemplateDefinitionTypeTypeDef(TypedDict):
    TemplateDefinitionArn: str
    ReplacementValues: NotRequired[Mapping[str, WorkloadIdentityReplacementValueEntryTypeDef]]


class GetOpenIDConnectProviderResponseTypeDef(TypedDict):
    Url: str
    ClientIDList: list[str]
    ThumbprintList: list[str]
    CreateDate: datetime
    Tags: list[TagTypeDef]
    ContextProvider: ContextProviderOutputTypeDef
    IdentityCenterInstanceArn: str
    IdentityStoreArn: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetSAMLProviderResponseTypeDef(TypedDict):
    SAMLProviderUUID: str
    SAMLMetadataDocument: str
    ContextProvider: ContextProviderOutputTypeDef
    SAMLKeyHashes: list[SAMLKeyHashEntryTypeDef]
    CreateDate: datetime
    ValidUntil: datetime
    Tags: list[TagTypeDef]
    AssertionEncryptionMode: AssertionEncryptionModeTypeType
    PrivateKeyList: list[SAMLPrivateKeyTypeDef]
    IdentityCenterInstanceArn: str
    IdentityStoreArn: str
    ResponseMetadata: ResponseMetadataTypeDef


ContextProviderUnionTypeDef = Union[ContextProviderTypeDef, ContextProviderOutputTypeDef]


class CreatePolicyResponseTypeDef(TypedDict):
    Policy: PolicyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetPolicyResponseTypeDef(TypedDict):
    Policy: PolicyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListPoliciesResponseTypeDef(TypedDict):
    Policies: list[PolicyTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateUserResponseTypeDef(TypedDict):
    User: UserTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetGroupResponseTypeDef(TypedDict):
    Group: GroupTypeDef
    Users: list[UserTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetUserResponseTypeDef(TypedDict):
    User: UserTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListUsersResponseTypeDef(TypedDict):
    Users: list[UserTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class VirtualMFADeviceTypeDef(TypedDict):
    SerialNumber: str
    Base32StringSeed: NotRequired[bytes]
    QRCodePNG: NotRequired[bytes]
    User: NotRequired[UserTypeDef]
    EnableDate: NotRequired[datetime]
    Tags: NotRequired[list[TagTypeDef]]


class DelegationRequestTypeDef(TypedDict):
    DelegationRequestId: NotRequired[str]
    OwnerAccountId: NotRequired[str]
    Description: NotRequired[str]
    RequestMessage: NotRequired[str]
    Permissions: NotRequired[DelegationPermissionOutputTypeDef]
    PermissionPolicy: NotRequired[str]
    RolePermissionRestrictionArns: NotRequired[list[str]]
    OwnerId: NotRequired[str]
    ApproverId: NotRequired[str]
    State: NotRequired[StateTypeType]
    ExpirationTime: NotRequired[datetime]
    RequestorId: NotRequired[str]
    RequestorName: NotRequired[str]
    CreateDate: NotRequired[datetime]
    SessionDuration: NotRequired[int]
    RedirectUrl: NotRequired[str]
    Notes: NotRequired[str]
    RejectionReason: NotRequired[str]
    OnlySendByOwner: NotRequired[bool]
    UpdatedTime: NotRequired[datetime]


DelegationPermissionUnionTypeDef = Union[
    DelegationPermissionTypeDef, DelegationPermissionOutputTypeDef
]


class GetServiceLinkedRoleDeletionStatusResponseTypeDef(TypedDict):
    Status: DeletionTaskStatusTypeType
    Reason: DeletionTaskFailureReasonTypeTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetServiceLastAccessedDetailsWithEntitiesResponseTypeDef(TypedDict):
    JobStatus: JobStatusTypeType
    JobCreationDate: datetime
    JobCompletionDate: datetime
    EntityDetailsList: list[EntityDetailsTypeDef]
    IsTruncated: bool
    Marker: str
    Error: ErrorDetailsTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class SimulatePrincipalPolicyRequestPaginateTypeDef(TypedDict):
    PolicySourceArn: str
    ActionNames: Sequence[str]
    PolicyInputList: NotRequired[Sequence[str]]
    PermissionsBoundaryPolicyInputList: NotRequired[Sequence[str]]
    PolicyExclusionList: NotRequired[Sequence[PolicyIdentifierTypeDef]]
    ResourceArns: NotRequired[Sequence[str]]
    ResourcePolicy: NotRequired[str]
    ResourceOwner: NotRequired[str]
    CallerArn: NotRequired[str]
    ContextEntries: NotRequired[Sequence[ContextEntryTypeDef]]
    ResourceHandlingOption: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class SimulatePrincipalPolicyRequestTypeDef(TypedDict):
    PolicySourceArn: str
    ActionNames: Sequence[str]
    PolicyInputList: NotRequired[Sequence[str]]
    PermissionsBoundaryPolicyInputList: NotRequired[Sequence[str]]
    PolicyExclusionList: NotRequired[Sequence[PolicyIdentifierTypeDef]]
    ResourceArns: NotRequired[Sequence[str]]
    ResourcePolicy: NotRequired[str]
    ResourceOwner: NotRequired[str]
    CallerArn: NotRequired[str]
    ContextEntries: NotRequired[Sequence[ContextEntryTypeDef]]
    ResourceHandlingOption: NotRequired[str]
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]


class ListPoliciesGrantingServiceAccessResponseTypeDef(TypedDict):
    PoliciesGrantingServiceAccess: list[ListPoliciesGrantingServiceAccessEntryTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetServerCertificateResponseTypeDef(TypedDict):
    ServerCertificate: ServerCertificateTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


PolicyDocumentTypeDef = Union[str, PolicyDocumentDictTypeDef]


class ResourceSpecificResultTypeDef(TypedDict):
    EvalResourceName: str
    EvalResourceDecision: PolicyEvaluationDecisionTypeType
    MatchedStatements: NotRequired[list[StatementTypeDef]]
    MissingContextValues: NotRequired[list[str]]
    EvalDecisionDetails: NotRequired[dict[str, PolicyEvaluationDecisionTypeType]]
    PermissionsBoundaryDecisionDetail: NotRequired[PermissionsBoundaryDecisionDetailTypeDef]


class GetServiceLastAccessedDetailsResponseTypeDef(TypedDict):
    JobStatus: JobStatusTypeType
    JobType: AccessAdvisorUsageGranularityTypeType
    JobCreationDate: datetime
    ServicesLastAccessed: list[ServiceLastAccessedTypeDef]
    JobCompletionDate: datetime
    IsTruncated: bool
    Marker: str
    Error: ErrorDetailsTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateWorkloadIdentityProviderOutboundSignerRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    OutboundSigner: WorkloadIdentityOutboundSignerConfigurationTypeDef
    SigningDelayInHours: NotRequired[int]


class DeleteWorkloadIdentityProviderOutboundSignerRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    OutboundSigner: WorkloadIdentityOutboundSignerConfigurationTypeDef


class DeleteWorkloadIdentityProviderOutboundSignerResponseTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    OutboundSigner: WorkloadIdentityOutboundSignerConfigurationTypeDef
    Status: Literal["SUCCEEDED"]
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateWorkloadIdentityProviderOutboundSignerRequestTypeDef(TypedDict):
    WorkloadIdentityProviderArn: str
    OutboundSigner: WorkloadIdentityOutboundSignerConfigurationTypeDef
    SigningDelayInHours: NotRequired[int]


class WorkloadIdentityOutboundSignerSummaryTypeDef(TypedDict):
    SignerType: WorkloadIdentityOutboundSignerTypeTypeType
    StartSigningTime: datetime
    Configuration: NotRequired[WorkloadIdentityOutboundSignerDetailConfigurationTypeDef]
    Status: NotRequired[WorkloadIdentityOutboundSignerStatusTypeType]
    SigningAlgorithm: NotRequired[str]
    EndSigningTime: NotRequired[datetime]
    DiscoveryExpirationTime: NotRequired[datetime]


class WorkloadIdentityOutboundSignersTypeDef(TypedDict):
    X509: NotRequired[list[WorkloadIdentityX509OutboundSignerDetailTypeDef]]
    Jwt: NotRequired[list[WorkloadIdentityJwtOutboundSignerDetailTypeDef]]
    OidcIssuerUri: NotRequired[str]
    BundleEndpointUrl: NotRequired[str]


class CreateWorkloadIdentityTemplateRequestTypeDef(TypedDict):
    Name: NotRequired[str]
    Description: NotRequired[str]
    ResourceScope: NotRequired[WorkloadIdentityResourceScopeTypeType]
    WorkloadIdentityProviderArn: NotRequired[str]
    PathPrefix: NotRequired[str]
    PathPattern: NotRequired[str]
    AttestationPolicy: NotRequired[str]
    Tags: NotRequired[Sequence[TagTypeDef]]
    TemplateDefinition: NotRequired[WorkloadIdentityTemplateDefinitionTypeTypeDef]


class CreateOpenIDConnectProviderRequestTypeDef(TypedDict):
    Url: str
    ClientIDList: NotRequired[Sequence[str]]
    ThumbprintList: NotRequired[Sequence[str]]
    Tags: NotRequired[Sequence[TagTypeDef]]
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]


class CreateSAMLProviderRequestServiceResourceCreateSamlProviderTypeDef(TypedDict):
    SAMLMetadataDocument: str
    Name: str
    Tags: NotRequired[Sequence[TagTypeDef]]
    AssertionEncryptionMode: NotRequired[AssertionEncryptionModeTypeType]
    AddPrivateKey: NotRequired[str]
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]


class CreateSAMLProviderRequestTypeDef(TypedDict):
    SAMLMetadataDocument: str
    Name: str
    Tags: NotRequired[Sequence[TagTypeDef]]
    AssertionEncryptionMode: NotRequired[AssertionEncryptionModeTypeType]
    AddPrivateKey: NotRequired[str]
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]


class UpdateOpenIDConnectProviderRequestTypeDef(TypedDict):
    OpenIDConnectProviderArn: str
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]
    RemoveContextProvider: NotRequired[bool]
    RemoveIdentityCenterInstance: NotRequired[bool]


class UpdateSAMLProviderRequestSamlProviderUpdateTypeDef(TypedDict):
    SAMLMetadataDocument: NotRequired[str]
    AssertionEncryptionMode: NotRequired[AssertionEncryptionModeTypeType]
    AddPrivateKey: NotRequired[str]
    RemovePrivateKey: NotRequired[str]
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]
    RemoveContextProvider: NotRequired[bool]
    RemoveIdentityCenterInstance: NotRequired[bool]


class UpdateSAMLProviderRequestTypeDef(TypedDict):
    SAMLProviderArn: str
    SAMLMetadataDocument: NotRequired[str]
    AssertionEncryptionMode: NotRequired[AssertionEncryptionModeTypeType]
    AddPrivateKey: NotRequired[str]
    RemovePrivateKey: NotRequired[str]
    ContextProvider: NotRequired[ContextProviderUnionTypeDef]
    IdentityCenterInstanceArn: NotRequired[str]
    RemoveContextProvider: NotRequired[bool]
    RemoveIdentityCenterInstance: NotRequired[bool]


class CreateVirtualMFADeviceResponseTypeDef(TypedDict):
    VirtualMFADevice: VirtualMFADeviceTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListVirtualMFADevicesResponseTypeDef(TypedDict):
    VirtualMFADevices: list[VirtualMFADeviceTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetDelegationRequestResponseTypeDef(TypedDict):
    DelegationRequest: DelegationRequestTypeDef
    PermissionCheckStatus: PermissionCheckStatusTypeType
    PermissionCheckResult: PermissionCheckResultTypeType
    ResponseMetadata: ResponseMetadataTypeDef


class ListDelegationRequestsResponseTypeDef(TypedDict):
    DelegationRequests: list[DelegationRequestTypeDef]
    Marker: str
    isTruncated: bool
    ResponseMetadata: ResponseMetadataTypeDef


class CreateDelegationRequestRequestTypeDef(TypedDict):
    Description: str
    Permissions: DelegationPermissionUnionTypeDef
    RequestorWorkflowId: str
    NotificationChannel: str
    SessionDuration: int
    OwnerAccountId: NotRequired[str]
    RequestMessage: NotRequired[str]
    RedirectUrl: NotRequired[str]
    OnlySendByOwner: NotRequired[bool]


class CreateWorkloadIdentityTemplateResponseTypeDef(TypedDict):
    Name: str
    TemplateId: str
    Description: str
    ResourceScope: WorkloadIdentityResourceScopeTypeType
    Arn: str
    WorkloadIdentityProviderArn: str
    PathPrefix: str
    PathPattern: str
    AttestationPolicy: PolicyDocumentTypeDef
    Tags: list[TagTypeDef]
    CreateDate: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class GetGroupPolicyResponseTypeDef(TypedDict):
    GroupName: str
    PolicyName: str
    PolicyDocument: PolicyDocumentTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetRolePolicyResponseTypeDef(TypedDict):
    RoleName: str
    PolicyName: str
    PolicyDocument: PolicyDocumentTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetUserPolicyResponseTypeDef(TypedDict):
    UserName: str
    PolicyName: str
    PolicyDocument: PolicyDocumentTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetWorkloadIdentityProviderResourcePolicyResponseTypeDef(TypedDict):
    Arn: str
    PolicyDocument: PolicyDocumentTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetWorkloadIdentityTemplateAttestationPolicyResponseTypeDef(TypedDict):
    WorkloadIdentityTemplateArn: str
    AttestationPolicy: PolicyDocumentTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class InlinePolicyTypeDef(TypedDict):
    PolicyName: str
    PolicyDocument: PolicyDocumentTypeDef


class PolicyDetailTypeDef(TypedDict):
    PolicyName: NotRequired[str]
    PolicyDocument: NotRequired[PolicyDocumentTypeDef]


class PolicyVersionTypeDef(TypedDict):
    Document: NotRequired[PolicyDocumentTypeDef]
    VersionId: NotRequired[str]
    IsDefaultVersion: NotRequired[bool]
    CreateDate: NotRequired[datetime]


class RoleTypeDef(TypedDict):
    Path: str
    RoleName: str
    RoleId: str
    Arn: str
    CreateDate: datetime
    AssumeRolePolicyDocument: NotRequired[PolicyDocumentTypeDef]
    Description: NotRequired[str]
    MaxSessionDuration: NotRequired[int]
    MaxSigninSessionDuration: NotRequired[int]
    PermissionsBoundary: NotRequired[AttachedPermissionsBoundaryTypeDef]
    Tags: NotRequired[list[TagTypeDef]]
    RoleLastUsed: NotRequired[RoleLastUsedTypeDef]
    SourceRoleTemplate: NotRequired[SourceRoleTemplateTypeDef]


class EvaluationResultTypeDef(TypedDict):
    EvalActionName: str
    EvalDecision: PolicyEvaluationDecisionTypeType
    EvalResourceName: NotRequired[str]
    MatchedStatements: NotRequired[list[StatementTypeDef]]
    MissingContextValues: NotRequired[list[str]]
    OrganizationsDecisionDetail: NotRequired[OrganizationsDecisionDetailTypeDef]
    PermissionsBoundaryDecisionDetail: NotRequired[PermissionsBoundaryDecisionDetailTypeDef]
    EvalDecisionDetails: NotRequired[dict[str, PolicyEvaluationDecisionTypeType]]
    ResourceSpecificResults: NotRequired[list[ResourceSpecificResultTypeDef]]


class ListWorkloadIdentityProviderOutboundSignersResponseTypeDef(TypedDict):
    OutboundSigners: list[WorkloadIdentityOutboundSignerSummaryTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateWorkloadIdentityProviderResponseTypeDef(TypedDict):
    Arn: str
    ResourceScope: WorkloadIdentityProviderScopeTypeType
    ProviderName: str
    ProviderId: str
    Description: str
    Scheme: WorkloadIdentityProviderSchemeTypeType
    WorkloadIdentityDomain: str
    OutboundSigners: WorkloadIdentityOutboundSignersTypeDef
    Tags: list[TagTypeDef]
    CreateDate: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class GetWorkloadIdentityProviderResponseTypeDef(TypedDict):
    Arn: str
    ResourceScope: WorkloadIdentityProviderScopeTypeType
    ProviderName: str
    ProviderId: str
    Description: str
    Scheme: WorkloadIdentityProviderSchemeTypeType
    WorkloadIdentityDomain: str
    OutboundSigners: WorkloadIdentityOutboundSignersTypeDef
    Tags: list[TagTypeDef]
    CreateDate: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class RoleTemplateVersionTypeDef(TypedDict):
    TemplateArn: NotRequired[str]
    TemplateName: NotRequired[str]
    TemplateVersionId: NotRequired[str]
    Description: NotRequired[str]
    MajorVersion: NotRequired[int]
    DefaultMinorVersion: NotRequired[int]
    ManagedByType: NotRequired[Literal["Service"]]
    ManagedByValue: NotRequired[str]
    Enabled: NotRequired[bool]
    MinorVersion: NotRequired[int]
    RoleNamePattern: NotRequired[str]
    RolePathPattern: NotRequired[str]
    RoleDescriptionPattern: NotRequired[str]
    AssumeRolePolicyDocumentTemplate: NotRequired[PolicyDocumentTypeDef]
    InlinePolicyTemplates: NotRequired[list[InlinePolicyTypeDef]]
    ManagedPolicyArns: NotRequired[list[str]]
    PermissionBoundaryArn: NotRequired[str]
    ParametersDefinition: NotRequired[list[ParameterDefinitionTypeDef]]
    RoleTagsTemplate: NotRequired[list[TagTemplateTypeDef]]
    MaxSessionDuration: NotRequired[int]
    VersionEnabled: NotRequired[bool]
    CreateTimestamp: NotRequired[datetime]
    UpdateTimestamp: NotRequired[datetime]


class GroupDetailTypeDef(TypedDict):
    Path: NotRequired[str]
    GroupName: NotRequired[str]
    GroupId: NotRequired[str]
    Arn: NotRequired[str]
    CreateDate: NotRequired[datetime]
    GroupPolicyList: NotRequired[list[PolicyDetailTypeDef]]
    AttachedManagedPolicies: NotRequired[list[AttachedPolicyTypeDef]]


class UserDetailTypeDef(TypedDict):
    Path: NotRequired[str]
    UserName: NotRequired[str]
    UserId: NotRequired[str]
    Arn: NotRequired[str]
    CreateDate: NotRequired[datetime]
    UserPolicyList: NotRequired[list[PolicyDetailTypeDef]]
    GroupList: NotRequired[list[str]]
    AttachedManagedPolicies: NotRequired[list[AttachedPolicyTypeDef]]
    PermissionsBoundary: NotRequired[AttachedPermissionsBoundaryTypeDef]
    Tags: NotRequired[list[TagTypeDef]]


class CreatePolicyVersionResponseTypeDef(TypedDict):
    PolicyVersion: PolicyVersionTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetPolicyVersionResponseTypeDef(TypedDict):
    PolicyVersion: PolicyVersionTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListPolicyVersionsResponseTypeDef(TypedDict):
    Versions: list[PolicyVersionTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ManagedPolicyDetailTypeDef(TypedDict):
    PolicyName: NotRequired[str]
    PolicyId: NotRequired[str]
    Arn: NotRequired[str]
    Path: NotRequired[str]
    DefaultVersionId: NotRequired[str]
    AttachmentCount: NotRequired[int]
    PermissionsBoundaryUsageCount: NotRequired[int]
    IsAttachable: NotRequired[bool]
    Description: NotRequired[str]
    CreateDate: NotRequired[datetime]
    UpdateDate: NotRequired[datetime]
    PolicyVersionList: NotRequired[list[PolicyVersionTypeDef]]


class AcquireRoleResponseTypeDef(TypedDict):
    Role: RoleTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateRoleResponseTypeDef(TypedDict):
    Role: RoleTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateServiceLinkedRoleResponseTypeDef(TypedDict):
    Role: RoleTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetRoleResponseTypeDef(TypedDict):
    Role: RoleTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class InstanceProfileTypeDef(TypedDict):
    Path: str
    InstanceProfileName: str
    InstanceProfileId: str
    Arn: str
    CreateDate: datetime
    Roles: list[RoleTypeDef]
    Tags: NotRequired[list[TagTypeDef]]


class ListRolesResponseTypeDef(TypedDict):
    Roles: list[RoleTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateRoleDescriptionResponseTypeDef(TypedDict):
    Role: RoleTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class SimulatePolicyResponseTypeDef(TypedDict):
    EvaluationResults: list[EvaluationResultTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetRoleTemplateVersionResponseTypeDef(TypedDict):
    RoleTemplateVersion: RoleTemplateVersionTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateInstanceProfileResponseTypeDef(TypedDict):
    InstanceProfile: InstanceProfileTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetInstanceProfileResponseTypeDef(TypedDict):
    InstanceProfile: InstanceProfileTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListInstanceProfilesForRoleResponseTypeDef(TypedDict):
    InstanceProfiles: list[InstanceProfileTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class ListInstanceProfilesResponseTypeDef(TypedDict):
    InstanceProfiles: list[InstanceProfileTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef


class RoleDetailTypeDef(TypedDict):
    Path: NotRequired[str]
    RoleName: NotRequired[str]
    RoleId: NotRequired[str]
    Arn: NotRequired[str]
    CreateDate: NotRequired[datetime]
    AssumeRolePolicyDocument: NotRequired[PolicyDocumentTypeDef]
    InstanceProfileList: NotRequired[list[InstanceProfileTypeDef]]
    RolePolicyList: NotRequired[list[PolicyDetailTypeDef]]
    AttachedManagedPolicies: NotRequired[list[AttachedPolicyTypeDef]]
    PermissionsBoundary: NotRequired[AttachedPermissionsBoundaryTypeDef]
    Tags: NotRequired[list[TagTypeDef]]
    RoleLastUsed: NotRequired[RoleLastUsedTypeDef]


class GetAccountAuthorizationDetailsResponseTypeDef(TypedDict):
    UserDetailList: list[UserDetailTypeDef]
    GroupDetailList: list[GroupDetailTypeDef]
    RoleDetailList: list[RoleDetailTypeDef]
    Policies: list[ManagedPolicyDetailTypeDef]
    IsTruncated: bool
    Marker: str
    ResponseMetadata: ResponseMetadataTypeDef
