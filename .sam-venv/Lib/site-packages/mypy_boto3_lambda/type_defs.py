"""
Type annotations for lambda service type definitions.

[Documentation](https://youtype.github.io/boto3_stubs_docs/mypy_boto3_lambda/type_defs/)

Copyright 2026 Vlad Emelianov

Usage::

    ```python
    from mypy_boto3_lambda.type_defs import AcceleratorConfigTypeDef

    data: AcceleratorConfigTypeDef = ...
    ```
"""

from __future__ import annotations

import sys
from collections.abc import Mapping, Sequence
from datetime import datetime
from typing import IO, Any, Union

from botocore.eventstream import EventStream
from botocore.response import StreamingBody

from .literals import (
    ApplicationLogLevelType,
    ArchitectureType,
    CapacityProviderPredefinedMetricTypeType,
    CapacityProviderScalingModeType,
    CapacityProviderStateType,
    CodeSigningPolicyType,
    DirectS3ReadType,
    DurableExecutionJobStatusType,
    EventSourceMappingMetricType,
    EventSourceMappingSystemLogLevelType,
    EventSourcePositionType,
    EventTypeType,
    ExecutionStatusType,
    FullDocumentType,
    FunctionUrlAuthTypeType,
    InvocationTypeType,
    InvokeModeType,
    KafkaEventSourceMappingConsumptionModeType,
    KafkaSchemaRegistryAuthTypeType,
    KafkaSchemaValidationAttributeType,
    LastUpdateStatusReasonCodeType,
    LastUpdateStatusType,
    LayerStateFilterType,
    LayerStateType,
    LogFormatType,
    LogTypeType,
    OperationActionType,
    OperationStatusType,
    OperationTypeType,
    PackageTypeType,
    PropagateTagsModeType,
    ProvisionedConcurrencyStatusEnumType,
    RecursiveLoopType,
    ResponseStreamingInvocationTypeType,
    RuntimeType,
    S3ObjectStorageModeType,
    SchemaRegistryEventRecordFormatType,
    SnapStartApplyOnType,
    SnapStartOptimizationStatusType,
    SourceAccessTypeType,
    StateReasonCodeType,
    StateType,
    StopDurableExecutionsByFunctionStatusFilterType,
    SystemLogLevelType,
    TracingModeType,
    UpdateRuntimeOnType,
)

if sys.version_info >= (3, 12):
    from typing import Literal, NotRequired, TypedDict
else:
    from typing_extensions import Literal, NotRequired, TypedDict


__all__ = (
    "AcceleratorConfigTypeDef",
    "AccountLimitTypeDef",
    "AccountUsageTypeDef",
    "AddLayerVersionPermissionRequestTypeDef",
    "AddLayerVersionPermissionResponseTypeDef",
    "AddPermissionRequestTypeDef",
    "AddPermissionResponseTypeDef",
    "AliasConfigurationResponseTypeDef",
    "AliasConfigurationTypeDef",
    "AliasRoutingConfigurationOutputTypeDef",
    "AliasRoutingConfigurationTypeDef",
    "AliasRoutingConfigurationUnionTypeDef",
    "AllowedPublishersOutputTypeDef",
    "AllowedPublishersTypeDef",
    "AllowedPublishersUnionTypeDef",
    "AmazonManagedKafkaEventSourceConfigOutputTypeDef",
    "AmazonManagedKafkaEventSourceConfigTypeDef",
    "AmazonManagedKafkaEventSourceConfigUnionTypeDef",
    "BlobTypeDef",
    "CallbackDetailsTypeDef",
    "CallbackFailedDetailsTypeDef",
    "CallbackOptionsTypeDef",
    "CallbackStartedDetailsTypeDef",
    "CallbackSucceededDetailsTypeDef",
    "CallbackTimedOutDetailsTypeDef",
    "CancelDurableExecutionJobRequestTypeDef",
    "CancelDurableExecutionJobResponseTypeDef",
    "CapacityProviderConfigTypeDef",
    "CapacityProviderLoggingConfigTypeDef",
    "CapacityProviderPermissionsConfigTypeDef",
    "CapacityProviderScalingConfigOutputTypeDef",
    "CapacityProviderScalingConfigTypeDef",
    "CapacityProviderScalingConfigUnionTypeDef",
    "CapacityProviderTelemetryConfigTypeDef",
    "CapacityProviderTypeDef",
    "CapacityProviderVpcConfigOutputTypeDef",
    "CapacityProviderVpcConfigTypeDef",
    "CapacityProviderVpcConfigUnionTypeDef",
    "ChainedInvokeDetailsTypeDef",
    "ChainedInvokeFailedDetailsTypeDef",
    "ChainedInvokeOptionsTypeDef",
    "ChainedInvokeStartedDetailsTypeDef",
    "ChainedInvokeStoppedDetailsTypeDef",
    "ChainedInvokeSucceededDetailsTypeDef",
    "ChainedInvokeTimedOutDetailsTypeDef",
    "CheckpointDurableExecutionRequestTypeDef",
    "CheckpointDurableExecutionResponseTypeDef",
    "CheckpointUpdatedExecutionStateTypeDef",
    "CodeSigningConfigTypeDef",
    "CodeSigningPoliciesTypeDef",
    "ConcurrencyResponseTypeDef",
    "ConcurrencyTypeDef",
    "ContextDetailsTypeDef",
    "ContextFailedDetailsTypeDef",
    "ContextOptionsTypeDef",
    "ContextSucceededDetailsTypeDef",
    "CorsOutputTypeDef",
    "CorsTypeDef",
    "CorsUnionTypeDef",
    "CreateAliasRequestTypeDef",
    "CreateCapacityProviderRequestTypeDef",
    "CreateCapacityProviderResponseTypeDef",
    "CreateCodeSigningConfigRequestTypeDef",
    "CreateCodeSigningConfigResponseTypeDef",
    "CreateEventSourceMappingRequestTypeDef",
    "CreateFunctionRequestTypeDef",
    "CreateFunctionUrlConfigRequestTypeDef",
    "CreateFunctionUrlConfigResponseTypeDef",
    "CreateLayerRequestTypeDef",
    "CreateLayerResponseTypeDef",
    "DeadLetterConfigTypeDef",
    "DeleteAliasRequestTypeDef",
    "DeleteCapacityProviderRequestTypeDef",
    "DeleteCapacityProviderResponseTypeDef",
    "DeleteCodeSigningConfigRequestTypeDef",
    "DeleteDurableExecutionRequestTypeDef",
    "DeleteDurableExecutionResponseTypeDef",
    "DeleteEventSourceMappingRequestTypeDef",
    "DeleteFunctionCodeSigningConfigRequestTypeDef",
    "DeleteFunctionConcurrencyRequestTypeDef",
    "DeleteFunctionEventInvokeConfigRequestTypeDef",
    "DeleteFunctionRequestTypeDef",
    "DeleteFunctionResponseTypeDef",
    "DeleteFunctionUrlConfigRequestTypeDef",
    "DeleteLayerRequestTypeDef",
    "DeleteLayerResponseTypeDef",
    "DeleteLayerVersionRequestTypeDef",
    "DeleteProvisionedConcurrencyConfigRequestTypeDef",
    "DeleteResourcePolicyRequestTypeDef",
    "DestinationConfigTypeDef",
    "DocumentDBEventSourceConfigTypeDef",
    "DurableConfigTypeDef",
    "DurableExecutionJobTypeDef",
    "EmptyResponseMetadataTypeDef",
    "EnvironmentErrorTypeDef",
    "EnvironmentResponseTypeDef",
    "EnvironmentTypeDef",
    "EphemeralStorageTypeDef",
    "ErrorObjectOutputTypeDef",
    "ErrorObjectTypeDef",
    "ErrorObjectUnionTypeDef",
    "EventErrorTypeDef",
    "EventInputTypeDef",
    "EventPauseReasonTypeDef",
    "EventResultTypeDef",
    "EventResumeReasonTypeDef",
    "EventSourceMappingConfigurationResponseTypeDef",
    "EventSourceMappingConfigurationTypeDef",
    "EventSourceMappingLoggingConfigTypeDef",
    "EventSourceMappingMetricsConfigOutputTypeDef",
    "EventSourceMappingMetricsConfigTypeDef",
    "EventSourceMappingMetricsConfigUnionTypeDef",
    "EventTypeDef",
    "ExecutionDetailsTypeDef",
    "ExecutionFailedDetailsTypeDef",
    "ExecutionPausedDetailsTypeDef",
    "ExecutionResumedDetailsTypeDef",
    "ExecutionStartedDetailsTypeDef",
    "ExecutionStoppedDetailsTypeDef",
    "ExecutionSucceededDetailsTypeDef",
    "ExecutionTimedOutDetailsTypeDef",
    "ExecutionTypeDef",
    "FileSystemConfigTypeDef",
    "FilterCriteriaErrorTypeDef",
    "FilterCriteriaOutputTypeDef",
    "FilterCriteriaTypeDef",
    "FilterCriteriaUnionTypeDef",
    "FilterTypeDef",
    "FunctionCodeLocationErrorTypeDef",
    "FunctionCodeLocationTypeDef",
    "FunctionCodeTypeDef",
    "FunctionConfigurationResponseTypeDef",
    "FunctionConfigurationTypeDef",
    "FunctionEventInvokeConfigResponseTypeDef",
    "FunctionEventInvokeConfigTypeDef",
    "FunctionRuntimeConfigTypeDef",
    "FunctionScalingConfigTypeDef",
    "FunctionUrlConfigTypeDef",
    "FunctionVersionsByCapacityProviderListItemTypeDef",
    "GetAccountSettingsResponseTypeDef",
    "GetAliasRequestTypeDef",
    "GetCapacityProviderRequestTypeDef",
    "GetCapacityProviderResponseTypeDef",
    "GetCodeSigningConfigRequestTypeDef",
    "GetCodeSigningConfigResponseTypeDef",
    "GetDurableExecutionHistoryRequestPaginateTypeDef",
    "GetDurableExecutionHistoryRequestTypeDef",
    "GetDurableExecutionHistoryResponseTypeDef",
    "GetDurableExecutionJobRequestTypeDef",
    "GetDurableExecutionJobResponseTypeDef",
    "GetDurableExecutionRequestTypeDef",
    "GetDurableExecutionResponseTypeDef",
    "GetDurableExecutionStateRequestPaginateTypeDef",
    "GetDurableExecutionStateRequestTypeDef",
    "GetDurableExecutionStateResponseTypeDef",
    "GetEventSourceMappingRequestTypeDef",
    "GetFunctionCodeSigningConfigRequestTypeDef",
    "GetFunctionCodeSigningConfigResponseTypeDef",
    "GetFunctionConcurrencyRequestTypeDef",
    "GetFunctionConcurrencyResponseTypeDef",
    "GetFunctionConfigurationRequestTypeDef",
    "GetFunctionConfigurationRequestWaitExtraExtraTypeDef",
    "GetFunctionConfigurationRequestWaitExtraTypeDef",
    "GetFunctionConfigurationRequestWaitTypeDef",
    "GetFunctionEventInvokeConfigRequestTypeDef",
    "GetFunctionRecursionConfigRequestTypeDef",
    "GetFunctionRecursionConfigResponseTypeDef",
    "GetFunctionRequestTypeDef",
    "GetFunctionRequestWaitExtraExtraTypeDef",
    "GetFunctionRequestWaitExtraTypeDef",
    "GetFunctionRequestWaitTypeDef",
    "GetFunctionResponseTypeDef",
    "GetFunctionScalingConfigRequestTypeDef",
    "GetFunctionScalingConfigResponseTypeDef",
    "GetFunctionUrlConfigRequestTypeDef",
    "GetFunctionUrlConfigResponseTypeDef",
    "GetLayerRequestTypeDef",
    "GetLayerRequestWaitExtraTypeDef",
    "GetLayerRequestWaitTypeDef",
    "GetLayerResponseTypeDef",
    "GetLayerVersionByArnRequestTypeDef",
    "GetLayerVersionPolicyRequestTypeDef",
    "GetLayerVersionPolicyResponseTypeDef",
    "GetLayerVersionRequestTypeDef",
    "GetLayerVersionResponseTypeDef",
    "GetPolicyRequestTypeDef",
    "GetPolicyResponseTypeDef",
    "GetProvisionedConcurrencyConfigRequestTypeDef",
    "GetProvisionedConcurrencyConfigResponseTypeDef",
    "GetResourcePolicyRequestTypeDef",
    "GetResourcePolicyResponseTypeDef",
    "GetRuntimeManagementConfigRequestTypeDef",
    "GetRuntimeManagementConfigResponseTypeDef",
    "ImageConfigErrorTypeDef",
    "ImageConfigOutputTypeDef",
    "ImageConfigResponseTypeDef",
    "ImageConfigTypeDef",
    "ImageConfigUnionTypeDef",
    "InstanceRequirementsOutputTypeDef",
    "InstanceRequirementsTypeDef",
    "InstanceRequirementsUnionTypeDef",
    "InvocationCompletedDetailsTypeDef",
    "InvocationRequestTypeDef",
    "InvocationResponseTypeDef",
    "InvokeAsyncRequestTypeDef",
    "InvokeAsyncResponseTypeDef",
    "InvokeResponseStreamUpdateTypeDef",
    "InvokeWithResponseStreamCompleteEventTypeDef",
    "InvokeWithResponseStreamRequestTypeDef",
    "InvokeWithResponseStreamResponseEventTypeDef",
    "InvokeWithResponseStreamResponseTypeDef",
    "KafkaSchemaRegistryAccessConfigTypeDef",
    "KafkaSchemaRegistryConfigOutputTypeDef",
    "KafkaSchemaRegistryConfigTypeDef",
    "KafkaSchemaValidationConfigTypeDef",
    "LambdaManagedInstancesCapacityProviderConfigTypeDef",
    "LayerTypeDef",
    "LayerVersionContentInputTypeDef",
    "LayerVersionContentOutputTypeDef",
    "LayerVersionsListItemTypeDef",
    "LayersListItemTypeDef",
    "ListAliasesRequestPaginateTypeDef",
    "ListAliasesRequestTypeDef",
    "ListAliasesResponseTypeDef",
    "ListCapacityProvidersRequestPaginateTypeDef",
    "ListCapacityProvidersRequestTypeDef",
    "ListCapacityProvidersResponseTypeDef",
    "ListCodeSigningConfigsRequestPaginateTypeDef",
    "ListCodeSigningConfigsRequestTypeDef",
    "ListCodeSigningConfigsResponseTypeDef",
    "ListDurableExecutionJobsRequestPaginateTypeDef",
    "ListDurableExecutionJobsRequestTypeDef",
    "ListDurableExecutionJobsResponseTypeDef",
    "ListDurableExecutionsByFunctionRequestPaginateTypeDef",
    "ListDurableExecutionsByFunctionRequestTypeDef",
    "ListDurableExecutionsByFunctionResponseTypeDef",
    "ListEventSourceMappingsRequestPaginateTypeDef",
    "ListEventSourceMappingsRequestTypeDef",
    "ListEventSourceMappingsResponseTypeDef",
    "ListFunctionEventInvokeConfigsRequestPaginateTypeDef",
    "ListFunctionEventInvokeConfigsRequestTypeDef",
    "ListFunctionEventInvokeConfigsResponseTypeDef",
    "ListFunctionUrlConfigsRequestPaginateTypeDef",
    "ListFunctionUrlConfigsRequestTypeDef",
    "ListFunctionUrlConfigsResponseTypeDef",
    "ListFunctionVersionsByCapacityProviderRequestPaginateTypeDef",
    "ListFunctionVersionsByCapacityProviderRequestTypeDef",
    "ListFunctionVersionsByCapacityProviderResponseTypeDef",
    "ListFunctionsByCodeSigningConfigRequestPaginateTypeDef",
    "ListFunctionsByCodeSigningConfigRequestTypeDef",
    "ListFunctionsByCodeSigningConfigResponseTypeDef",
    "ListFunctionsRequestPaginateTypeDef",
    "ListFunctionsRequestTypeDef",
    "ListFunctionsResponseTypeDef",
    "ListLayerVersionsRequestPaginateTypeDef",
    "ListLayerVersionsRequestTypeDef",
    "ListLayerVersionsResponseTypeDef",
    "ListLayersRequestPaginateTypeDef",
    "ListLayersRequestTypeDef",
    "ListLayersResponseTypeDef",
    "ListProvisionedConcurrencyConfigsRequestPaginateTypeDef",
    "ListProvisionedConcurrencyConfigsRequestTypeDef",
    "ListProvisionedConcurrencyConfigsResponseTypeDef",
    "ListTagsRequestTypeDef",
    "ListTagsResponseTypeDef",
    "ListVersionsByFunctionRequestPaginateTypeDef",
    "ListVersionsByFunctionRequestTypeDef",
    "ListVersionsByFunctionResponseTypeDef",
    "LoggingConfigTypeDef",
    "OnFailureTypeDef",
    "OnSuccessTypeDef",
    "OperationTypeDef",
    "OperationUpdateTypeDef",
    "PaginatorConfigTypeDef",
    "PauseDetailsTypeDef",
    "PauseDurableExecutionRequestTypeDef",
    "PropagateTagsOutputTypeDef",
    "PropagateTagsTypeDef",
    "PropagateTagsUnionTypeDef",
    "ProvisionedConcurrencyConfigListItemTypeDef",
    "ProvisionedPollerConfigTypeDef",
    "PublishLayerVersionRequestTypeDef",
    "PublishLayerVersionResponseTypeDef",
    "PublishVersionRequestTypeDef",
    "PutFunctionCodeSigningConfigRequestTypeDef",
    "PutFunctionCodeSigningConfigResponseTypeDef",
    "PutFunctionConcurrencyRequestTypeDef",
    "PutFunctionEventInvokeConfigRequestTypeDef",
    "PutFunctionRecursionConfigRequestTypeDef",
    "PutFunctionRecursionConfigResponseTypeDef",
    "PutFunctionScalingConfigRequestTypeDef",
    "PutFunctionScalingConfigResponseTypeDef",
    "PutProvisionedConcurrencyConfigRequestTypeDef",
    "PutProvisionedConcurrencyConfigResponseTypeDef",
    "PutResourcePolicyRequestTypeDef",
    "PutResourcePolicyResponseTypeDef",
    "PutRuntimeManagementConfigRequestTypeDef",
    "PutRuntimeManagementConfigResponseTypeDef",
    "RemoveLayerVersionPermissionRequestTypeDef",
    "RemovePermissionRequestTypeDef",
    "ResolvedS3ObjectTypeDef",
    "ResponseMetadataTypeDef",
    "ResumeDurableExecutionRequestTypeDef",
    "RetryDetailsTypeDef",
    "RuntimeVersionConfigTypeDef",
    "RuntimeVersionErrorTypeDef",
    "S3FilesConfigTypeDef",
    "ScalingConfigTypeDef",
    "SelfManagedEventSourceOutputTypeDef",
    "SelfManagedEventSourceTypeDef",
    "SelfManagedEventSourceUnionTypeDef",
    "SelfManagedKafkaEventSourceConfigOutputTypeDef",
    "SelfManagedKafkaEventSourceConfigTypeDef",
    "SelfManagedKafkaEventSourceConfigUnionTypeDef",
    "SendDurableExecutionCallbackFailureRequestTypeDef",
    "SendDurableExecutionCallbackHeartbeatRequestTypeDef",
    "SendDurableExecutionCallbackSuccessRequestTypeDef",
    "SnapStartResponseTypeDef",
    "SnapStartTypeDef",
    "SourceAccessConfigurationTypeDef",
    "StepDetailsTypeDef",
    "StepFailedDetailsTypeDef",
    "StepOptionsTypeDef",
    "StepSucceededDetailsTypeDef",
    "StopDurableExecutionRequestTypeDef",
    "StopDurableExecutionResponseTypeDef",
    "StopDurableExecutionsByFunctionDetailsTypeDef",
    "StopDurableExecutionsByFunctionRequestTypeDef",
    "StopDurableExecutionsByFunctionResponseTypeDef",
    "TagResourceRequestTypeDef",
    "TagsErrorTypeDef",
    "TargetTrackingScalingPolicyTypeDef",
    "TenancyConfigTypeDef",
    "TimestampTypeDef",
    "TraceHeaderTypeDef",
    "TracingConfigResponseTypeDef",
    "TracingConfigTypeDef",
    "UntagResourceRequestTypeDef",
    "UpdateAliasRequestTypeDef",
    "UpdateCapacityProviderRequestTypeDef",
    "UpdateCapacityProviderResponseTypeDef",
    "UpdateCodeSigningConfigRequestTypeDef",
    "UpdateCodeSigningConfigResponseTypeDef",
    "UpdateEventSourceMappingRequestTypeDef",
    "UpdateFunctionCodeRequestTypeDef",
    "UpdateFunctionConfigurationRequestTypeDef",
    "UpdateFunctionEventInvokeConfigRequestTypeDef",
    "UpdateFunctionUrlConfigRequestTypeDef",
    "UpdateFunctionUrlConfigResponseTypeDef",
    "UpdateLayerRequestTypeDef",
    "UpdateLayerResponseTypeDef",
    "VpcConfigResponseTypeDef",
    "VpcConfigTypeDef",
    "WaitCancelledDetailsTypeDef",
    "WaitDetailsTypeDef",
    "WaitOptionsTypeDef",
    "WaitStartedDetailsTypeDef",
    "WaitSucceededDetailsTypeDef",
    "WaiterConfigTypeDef",
)


class AcceleratorConfigTypeDef(TypedDict):
    AcceleratorMemorySize: int


class AccountLimitTypeDef(TypedDict):
    TotalCodeSize: NotRequired[int]
    CodeSizeUnzipped: NotRequired[int]
    CodeSizeZipped: NotRequired[int]
    ConcurrentExecutions: NotRequired[int]
    UnreservedConcurrentExecutions: NotRequired[int]


class AccountUsageTypeDef(TypedDict):
    TotalCodeSize: NotRequired[int]
    FunctionCount: NotRequired[int]


class AddLayerVersionPermissionRequestTypeDef(TypedDict):
    LayerName: str
    VersionNumber: int
    StatementId: str
    Action: str
    Principal: str
    OrganizationId: NotRequired[str]
    RevisionId: NotRequired[str]


class ResponseMetadataTypeDef(TypedDict):
    RequestId: str
    HTTPStatusCode: int
    HTTPHeaders: dict[str, str]
    RetryAttempts: int
    HostId: NotRequired[str]


class AddPermissionRequestTypeDef(TypedDict):
    FunctionName: str
    StatementId: str
    Action: str
    Principal: str
    SourceArn: NotRequired[str]
    FunctionUrlAuthType: NotRequired[FunctionUrlAuthTypeType]
    InvokedViaFunctionUrl: NotRequired[bool]
    SourceAccount: NotRequired[str]
    EventSourceToken: NotRequired[str]
    Qualifier: NotRequired[str]
    RevisionId: NotRequired[str]
    PrincipalOrgID: NotRequired[str]


class AliasRoutingConfigurationOutputTypeDef(TypedDict):
    AdditionalVersionWeights: NotRequired[dict[str, float]]


class AliasRoutingConfigurationTypeDef(TypedDict):
    AdditionalVersionWeights: NotRequired[Mapping[str, float]]


class AllowedPublishersOutputTypeDef(TypedDict):
    SigningProfileVersionArns: list[str]


class AllowedPublishersTypeDef(TypedDict):
    SigningProfileVersionArns: Sequence[str]


BlobTypeDef = Union[str, bytes, IO[Any], StreamingBody]


class ErrorObjectOutputTypeDef(TypedDict):
    ErrorMessage: NotRequired[str]
    ErrorType: NotRequired[str]
    ErrorData: NotRequired[str]
    StackTrace: NotRequired[list[str]]


class CallbackOptionsTypeDef(TypedDict):
    TimeoutSeconds: NotRequired[int]
    HeartbeatTimeoutSeconds: NotRequired[int]


class CallbackStartedDetailsTypeDef(TypedDict):
    CallbackId: str
    HeartbeatTimeout: NotRequired[int]
    Timeout: NotRequired[int]


class EventResultTypeDef(TypedDict):
    Payload: NotRequired[str]
    Truncated: NotRequired[bool]


class CancelDurableExecutionJobRequestTypeDef(TypedDict):
    FunctionName: str
    JobId: str


class LambdaManagedInstancesCapacityProviderConfigTypeDef(TypedDict):
    CapacityProviderArn: str
    PerExecutionEnvironmentMaxConcurrency: NotRequired[int]
    ExecutionEnvironmentMemoryGiBPerVCpu: NotRequired[float]


class CapacityProviderLoggingConfigTypeDef(TypedDict):
    SystemLogLevel: NotRequired[SystemLogLevelType]
    LogGroup: NotRequired[str]


class CapacityProviderPermissionsConfigTypeDef(TypedDict):
    CapacityProviderOperatorRoleArn: str


class TargetTrackingScalingPolicyTypeDef(TypedDict):
    PredefinedMetricType: CapacityProviderPredefinedMetricTypeType
    TargetValue: float


class CapacityProviderVpcConfigOutputTypeDef(TypedDict):
    SubnetIds: list[str]
    SecurityGroupIds: list[str]


class InstanceRequirementsOutputTypeDef(TypedDict):
    Architectures: NotRequired[list[ArchitectureType]]
    AllowedInstanceTypes: NotRequired[list[str]]
    ExcludedInstanceTypes: NotRequired[list[str]]


class PropagateTagsOutputTypeDef(TypedDict):
    Mode: NotRequired[PropagateTagsModeType]
    ExplicitTags: NotRequired[dict[str, str]]


class CapacityProviderVpcConfigTypeDef(TypedDict):
    SubnetIds: Sequence[str]
    SecurityGroupIds: Sequence[str]


class ChainedInvokeOptionsTypeDef(TypedDict):
    FunctionName: str
    TenantId: NotRequired[str]
    ClientContext: NotRequired[str]
    XAmznTraceId: NotRequired[str]


class EventInputTypeDef(TypedDict):
    Payload: NotRequired[str]
    Truncated: NotRequired[bool]


class CodeSigningPoliciesTypeDef(TypedDict):
    UntrustedArtifactOnDeployment: NotRequired[CodeSigningPolicyType]


class ConcurrencyTypeDef(TypedDict):
    ReservedConcurrentExecutions: NotRequired[int]


class ContextOptionsTypeDef(TypedDict):
    ReplayChildren: NotRequired[bool]


class CorsOutputTypeDef(TypedDict):
    AllowCredentials: NotRequired[bool]
    AllowHeaders: NotRequired[list[str]]
    AllowMethods: NotRequired[list[str]]
    AllowOrigins: NotRequired[list[str]]
    ExposeHeaders: NotRequired[list[str]]
    MaxAge: NotRequired[int]


class CorsTypeDef(TypedDict):
    AllowCredentials: NotRequired[bool]
    AllowHeaders: NotRequired[Sequence[str]]
    AllowMethods: NotRequired[Sequence[str]]
    AllowOrigins: NotRequired[Sequence[str]]
    ExposeHeaders: NotRequired[Sequence[str]]
    MaxAge: NotRequired[int]


class DocumentDBEventSourceConfigTypeDef(TypedDict):
    DatabaseName: NotRequired[str]
    CollectionName: NotRequired[str]
    FullDocument: NotRequired[FullDocumentType]


class EventSourceMappingLoggingConfigTypeDef(TypedDict):
    SystemLogLevel: NotRequired[EventSourceMappingSystemLogLevelType]


class ProvisionedPollerConfigTypeDef(TypedDict):
    MinimumPollers: NotRequired[int]
    MaximumPollers: NotRequired[int]
    PollerGroupName: NotRequired[str]


class ScalingConfigTypeDef(TypedDict):
    MaximumConcurrency: NotRequired[int]


SourceAccessConfigurationTypeDef = TypedDict(
    "SourceAccessConfigurationTypeDef",
    {
        "Type": NotRequired[SourceAccessTypeType],
        "URI": NotRequired[str],
    },
)
TimestampTypeDef = Union[datetime, str]


class DeadLetterConfigTypeDef(TypedDict):
    TargetArn: NotRequired[str]


class DurableConfigTypeDef(TypedDict):
    KMSKeyArn: NotRequired[str]
    RetentionPeriodInDays: NotRequired[int]
    ExecutionTimeout: NotRequired[int]


class EnvironmentTypeDef(TypedDict):
    Variables: NotRequired[Mapping[str, str]]


class EphemeralStorageTypeDef(TypedDict):
    Size: int


class FunctionRuntimeConfigTypeDef(TypedDict):
    RuntimeArn: str
    RuntimeAlias: str


class LoggingConfigTypeDef(TypedDict):
    LogFormat: NotRequired[LogFormatType]
    ApplicationLogLevel: NotRequired[ApplicationLogLevelType]
    SystemLogLevel: NotRequired[SystemLogLevelType]
    LogGroup: NotRequired[str]


class SnapStartTypeDef(TypedDict):
    ApplyOn: NotRequired[SnapStartApplyOnType]


class TenancyConfigTypeDef(TypedDict):
    TenantIsolationMode: Literal["PER_TENANT"]


class TracingConfigTypeDef(TypedDict):
    Mode: NotRequired[TracingModeType]


class VpcConfigTypeDef(TypedDict):
    SubnetIds: NotRequired[Sequence[str]]
    SecurityGroupIds: NotRequired[Sequence[str]]
    Ipv6AllowedForDualStack: NotRequired[bool]


class CreateLayerRequestTypeDef(TypedDict):
    LayerName: str
    Description: NotRequired[str]
    Tags: NotRequired[Mapping[str, str]]


class DeleteAliasRequestTypeDef(TypedDict):
    FunctionName: str
    Name: str


class DeleteCapacityProviderRequestTypeDef(TypedDict):
    CapacityProviderName: str


class DeleteCodeSigningConfigRequestTypeDef(TypedDict):
    CodeSigningConfigArn: str


class DeleteDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str


class DeleteEventSourceMappingRequestTypeDef(TypedDict):
    UUID: str


class DeleteFunctionCodeSigningConfigRequestTypeDef(TypedDict):
    FunctionName: str


class DeleteFunctionConcurrencyRequestTypeDef(TypedDict):
    FunctionName: str


class DeleteFunctionEventInvokeConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class DeleteFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class DeleteFunctionUrlConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class DeleteLayerRequestTypeDef(TypedDict):
    LayerName: str


class DeleteLayerVersionRequestTypeDef(TypedDict):
    LayerName: str
    VersionNumber: int


class DeleteProvisionedConcurrencyConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: str


class DeleteResourcePolicyRequestTypeDef(TypedDict):
    ResourceArn: str
    RevisionId: NotRequired[str]


class OnFailureTypeDef(TypedDict):
    Destination: NotRequired[str]


class OnSuccessTypeDef(TypedDict):
    Destination: NotRequired[str]


class DurableExecutionJobTypeDef(TypedDict):
    JobId: str
    JobStatus: DurableExecutionJobStatusType
    JobType: Literal["StopDurableExecutionsByFunction"]
    StartTimestamp: datetime
    EndTimestamp: NotRequired[datetime]
    Qualifier: NotRequired[str]
    DryRun: NotRequired[bool]


class EnvironmentErrorTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    Message: NotRequired[str]


class ErrorObjectTypeDef(TypedDict):
    ErrorMessage: NotRequired[str]
    ErrorType: NotRequired[str]
    ErrorData: NotRequired[str]
    StackTrace: NotRequired[Sequence[str]]


class EventPauseReasonTypeDef(TypedDict):
    Payload: NotRequired[str]
    Truncated: NotRequired[bool]


class EventResumeReasonTypeDef(TypedDict):
    Payload: NotRequired[str]
    Truncated: NotRequired[bool]


class EventSourceMappingMetricsConfigOutputTypeDef(TypedDict):
    Metrics: NotRequired[list[EventSourceMappingMetricType]]


class FilterCriteriaErrorTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    Message: NotRequired[str]


class SelfManagedEventSourceOutputTypeDef(TypedDict):
    Endpoints: NotRequired[dict[Literal["KAFKA_BOOTSTRAP_SERVERS"], list[str]]]


class EventSourceMappingMetricsConfigTypeDef(TypedDict):
    Metrics: NotRequired[Sequence[EventSourceMappingMetricType]]


class WaitStartedDetailsTypeDef(TypedDict):
    Duration: int
    ScheduledEndTimestamp: datetime


class WaitSucceededDetailsTypeDef(TypedDict):
    Duration: NotRequired[int]


class ExecutionDetailsTypeDef(TypedDict):
    InputPayload: NotRequired[str]


class ExecutionTypeDef(TypedDict):
    DurableExecutionArn: str
    DurableExecutionName: str
    FunctionArn: str
    Status: ExecutionStatusType
    StartTimestamp: datetime
    EndTimestamp: NotRequired[datetime]
    KMSKeyArn: NotRequired[str]


class S3FilesConfigTypeDef(TypedDict):
    DirectS3Read: NotRequired[DirectS3ReadType]


class FilterTypeDef(TypedDict):
    Pattern: NotRequired[str]


class FunctionCodeLocationErrorTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    Message: NotRequired[str]


class ResolvedS3ObjectTypeDef(TypedDict):
    S3Bucket: NotRequired[str]
    S3Key: NotRequired[str]
    S3ObjectVersion: NotRequired[str]


class LayerTypeDef(TypedDict):
    Arn: NotRequired[str]
    CodeSize: NotRequired[int]
    SigningProfileVersionArn: NotRequired[str]
    SigningJobArn: NotRequired[str]


class SnapStartResponseTypeDef(TypedDict):
    ApplyOn: NotRequired[SnapStartApplyOnType]
    OptimizationStatus: NotRequired[SnapStartOptimizationStatusType]


class TracingConfigResponseTypeDef(TypedDict):
    Mode: NotRequired[TracingModeType]


class VpcConfigResponseTypeDef(TypedDict):
    SubnetIds: NotRequired[list[str]]
    SecurityGroupIds: NotRequired[list[str]]
    VpcId: NotRequired[str]
    Ipv6AllowedForDualStack: NotRequired[bool]


class FunctionScalingConfigTypeDef(TypedDict):
    MinExecutionEnvironments: NotRequired[int]
    MaxExecutionEnvironments: NotRequired[int]


class FunctionVersionsByCapacityProviderListItemTypeDef(TypedDict):
    FunctionArn: str
    State: StateType


class GetAliasRequestTypeDef(TypedDict):
    FunctionName: str
    Name: str


class GetCapacityProviderRequestTypeDef(TypedDict):
    CapacityProviderName: str


class GetCodeSigningConfigRequestTypeDef(TypedDict):
    CodeSigningConfigArn: str


class PaginatorConfigTypeDef(TypedDict):
    MaxItems: NotRequired[int]
    PageSize: NotRequired[int]
    StartingToken: NotRequired[str]


class GetDurableExecutionHistoryRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    IncludeExecutionData: NotRequired[bool]
    MaxItems: NotRequired[int]
    Marker: NotRequired[str]
    ReverseOrder: NotRequired[bool]


class GetDurableExecutionJobRequestTypeDef(TypedDict):
    FunctionName: str
    JobId: str


class StopDurableExecutionsByFunctionDetailsTypeDef(TypedDict):
    Qualifier: NotRequired[str]
    ExecutionStatuses: NotRequired[list[StopDurableExecutionsByFunctionStatusFilterType]]
    StartedBefore: NotRequired[datetime]
    DryRun: NotRequired[bool]
    ApproximateExecutionsToStopCount: NotRequired[int]
    StoppedExecutionCount: NotRequired[int]
    StopReason: NotRequired[str]


class GetDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    IncludeExecutionData: NotRequired[bool]


class PauseDetailsTypeDef(TypedDict):
    PauseRequestTimestamp: datetime
    ExecutionTimeoutPaused: bool
    Reason: NotRequired[str]


class TraceHeaderTypeDef(TypedDict):
    XAmznTraceId: NotRequired[str]


class GetDurableExecutionStateRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    CheckpointToken: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class GetEventSourceMappingRequestTypeDef(TypedDict):
    UUID: str


class GetFunctionCodeSigningConfigRequestTypeDef(TypedDict):
    FunctionName: str


class GetFunctionConcurrencyRequestTypeDef(TypedDict):
    FunctionName: str


class GetFunctionConfigurationRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class WaiterConfigTypeDef(TypedDict):
    Delay: NotRequired[int]
    MaxAttempts: NotRequired[int]


class GetFunctionEventInvokeConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class GetFunctionRecursionConfigRequestTypeDef(TypedDict):
    FunctionName: str


class GetFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class TagsErrorTypeDef(TypedDict):
    ErrorCode: str
    Message: str


class GetFunctionScalingConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: str


class GetFunctionUrlConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class GetLayerRequestTypeDef(TypedDict):
    LayerName: str


class GetLayerVersionByArnRequestTypeDef(TypedDict):
    Arn: str


class GetLayerVersionPolicyRequestTypeDef(TypedDict):
    LayerName: str
    VersionNumber: int


class GetLayerVersionRequestTypeDef(TypedDict):
    LayerName: str
    VersionNumber: int


class GetPolicyRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class GetProvisionedConcurrencyConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: str


class GetResourcePolicyRequestTypeDef(TypedDict):
    ResourceArn: str


class GetRuntimeManagementConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]


class ImageConfigErrorTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    Message: NotRequired[str]


class ImageConfigOutputTypeDef(TypedDict):
    EntryPoint: NotRequired[list[str]]
    Command: NotRequired[list[str]]
    WorkingDirectory: NotRequired[str]


class ImageConfigTypeDef(TypedDict):
    EntryPoint: NotRequired[Sequence[str]]
    Command: NotRequired[Sequence[str]]
    WorkingDirectory: NotRequired[str]


class InstanceRequirementsTypeDef(TypedDict):
    Architectures: NotRequired[Sequence[ArchitectureType]]
    AllowedInstanceTypes: NotRequired[Sequence[str]]
    ExcludedInstanceTypes: NotRequired[Sequence[str]]


class InvokeResponseStreamUpdateTypeDef(TypedDict):
    Payload: NotRequired[bytes]


class InvokeWithResponseStreamCompleteEventTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    ErrorDetails: NotRequired[str]
    LogResult: NotRequired[str]


KafkaSchemaRegistryAccessConfigTypeDef = TypedDict(
    "KafkaSchemaRegistryAccessConfigTypeDef",
    {
        "Type": NotRequired[KafkaSchemaRegistryAuthTypeType],
        "URI": NotRequired[str],
    },
)


class KafkaSchemaValidationConfigTypeDef(TypedDict):
    Attribute: NotRequired[KafkaSchemaValidationAttributeType]


class LayerVersionsListItemTypeDef(TypedDict):
    LayerVersionArn: NotRequired[str]
    Version: NotRequired[int]
    Description: NotRequired[str]
    CreatedDate: NotRequired[str]
    CompatibleArchitectures: NotRequired[list[ArchitectureType]]
    CompatibleRuntimes: NotRequired[list[RuntimeType]]
    LicenseInfo: NotRequired[str]


class ListAliasesRequestTypeDef(TypedDict):
    FunctionName: str
    FunctionVersion: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListCapacityProvidersRequestTypeDef(TypedDict):
    State: NotRequired[CapacityProviderStateType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListCodeSigningConfigsRequestTypeDef(TypedDict):
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListDurableExecutionJobsRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    JobStatuses: NotRequired[Sequence[DurableExecutionJobStatusType]]
    JobType: NotRequired[Literal["StopDurableExecutionsByFunction"]]
    DryRun: NotRequired[bool]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListEventSourceMappingsRequestTypeDef(TypedDict):
    EventSourceArn: NotRequired[str]
    FunctionName: NotRequired[str]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListFunctionEventInvokeConfigsRequestTypeDef(TypedDict):
    FunctionName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListFunctionUrlConfigsRequestTypeDef(TypedDict):
    FunctionName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListFunctionVersionsByCapacityProviderRequestTypeDef(TypedDict):
    CapacityProviderName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListFunctionsByCodeSigningConfigRequestTypeDef(TypedDict):
    CodeSigningConfigArn: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListFunctionsRequestTypeDef(TypedDict):
    MasterRegion: NotRequired[str]
    FunctionVersion: NotRequired[Literal["ALL"]]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListLayerVersionsRequestTypeDef(TypedDict):
    LayerName: str
    CompatibleArchitecture: NotRequired[ArchitectureType]
    CompatibleRuntime: NotRequired[RuntimeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ListLayersRequestTypeDef(TypedDict):
    CompatibleArchitecture: NotRequired[ArchitectureType]
    CompatibleRuntime: NotRequired[RuntimeType]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]
    States: NotRequired[Sequence[LayerStateFilterType]]


class ListProvisionedConcurrencyConfigsRequestTypeDef(TypedDict):
    FunctionName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class ProvisionedConcurrencyConfigListItemTypeDef(TypedDict):
    FunctionArn: NotRequired[str]
    RequestedProvisionedConcurrentExecutions: NotRequired[int]
    AvailableProvisionedConcurrentExecutions: NotRequired[int]
    AllocatedProvisionedConcurrentExecutions: NotRequired[int]
    Status: NotRequired[ProvisionedConcurrencyStatusEnumType]
    StatusReason: NotRequired[str]
    LastModified: NotRequired[str]


class ListTagsRequestTypeDef(TypedDict):
    Resource: str


class ListVersionsByFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class WaitDetailsTypeDef(TypedDict):
    ScheduledEndTimestamp: NotRequired[datetime]


class StepOptionsTypeDef(TypedDict):
    NextAttemptDelaySeconds: NotRequired[int]


class WaitOptionsTypeDef(TypedDict):
    WaitSeconds: NotRequired[int]


class PauseDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    ClientToken: NotRequired[str]
    Reason: NotRequired[str]
    ExecutionTimeoutPaused: NotRequired[bool]


class PropagateTagsTypeDef(TypedDict):
    Mode: NotRequired[PropagateTagsModeType]
    ExplicitTags: NotRequired[Mapping[str, str]]


class PublishVersionRequestTypeDef(TypedDict):
    FunctionName: str
    CodeSha256: NotRequired[str]
    Description: NotRequired[str]
    RevisionId: NotRequired[str]
    PublishTo: NotRequired[Literal["LATEST_PUBLISHED"]]


class PutFunctionCodeSigningConfigRequestTypeDef(TypedDict):
    CodeSigningConfigArn: str
    FunctionName: str


class PutFunctionConcurrencyRequestTypeDef(TypedDict):
    FunctionName: str
    ReservedConcurrentExecutions: int


class PutFunctionRecursionConfigRequestTypeDef(TypedDict):
    FunctionName: str
    RecursiveLoop: RecursiveLoopType


class PutProvisionedConcurrencyConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: str
    ProvisionedConcurrentExecutions: int


class PutResourcePolicyRequestTypeDef(TypedDict):
    ResourceArn: str
    Policy: str
    RevisionId: NotRequired[str]


class PutRuntimeManagementConfigRequestTypeDef(TypedDict):
    FunctionName: str
    UpdateRuntimeOn: UpdateRuntimeOnType
    Qualifier: NotRequired[str]
    RuntimeVersionArn: NotRequired[str]


class RemoveLayerVersionPermissionRequestTypeDef(TypedDict):
    LayerName: str
    VersionNumber: int
    StatementId: str
    RevisionId: NotRequired[str]


class RemovePermissionRequestTypeDef(TypedDict):
    FunctionName: str
    StatementId: str
    Qualifier: NotRequired[str]
    RevisionId: NotRequired[str]


class ResumeDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    ClientToken: NotRequired[str]
    Reason: NotRequired[str]


class RetryDetailsTypeDef(TypedDict):
    CurrentAttempt: NotRequired[int]
    NextAttemptDelaySeconds: NotRequired[int]


class RuntimeVersionErrorTypeDef(TypedDict):
    ErrorCode: NotRequired[str]
    Message: NotRequired[str]


class SelfManagedEventSourceTypeDef(TypedDict):
    Endpoints: NotRequired[Mapping[Literal["KAFKA_BOOTSTRAP_SERVERS"], Sequence[str]]]


class SendDurableExecutionCallbackHeartbeatRequestTypeDef(TypedDict):
    CallbackId: str


class TagResourceRequestTypeDef(TypedDict):
    Resource: str
    Tags: Mapping[str, str]


class UntagResourceRequestTypeDef(TypedDict):
    Resource: str
    TagKeys: Sequence[str]


class UpdateLayerRequestTypeDef(TypedDict):
    LayerName: str
    Description: NotRequired[str]


class AddLayerVersionPermissionResponseTypeDef(TypedDict):
    Statement: str
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class AddPermissionResponseTypeDef(TypedDict):
    Statement: str
    ResponseMetadata: ResponseMetadataTypeDef


class CancelDurableExecutionJobResponseTypeDef(TypedDict):
    JobId: str
    JobStatus: DurableExecutionJobStatusType
    JobType: Literal["StopDurableExecutionsByFunction"]
    ResponseMetadata: ResponseMetadataTypeDef


class ConcurrencyResponseTypeDef(TypedDict):
    ReservedConcurrentExecutions: int
    ResponseMetadata: ResponseMetadataTypeDef


class CreateLayerResponseTypeDef(TypedDict):
    LayerName: str
    LayerArn: str
    Description: str
    State: LayerStateType
    LastModified: str
    StateReason: str
    StateReasonCode: Literal["InternalError"]
    LastUpdateStatus: LastUpdateStatusType
    LastUpdateStatusReason: str
    LastUpdateStatusReasonCode: Literal["InternalError"]
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteDurableExecutionResponseTypeDef(TypedDict):
    DeletionRequestTimestamp: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteFunctionResponseTypeDef(TypedDict):
    StatusCode: int
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteLayerResponseTypeDef(TypedDict):
    LayerName: str
    LayerArn: str
    Description: str
    State: LayerStateType
    LastModified: str
    ResponseMetadata: ResponseMetadataTypeDef


class EmptyResponseMetadataTypeDef(TypedDict):
    ResponseMetadata: ResponseMetadataTypeDef


class GetAccountSettingsResponseTypeDef(TypedDict):
    AccountLimit: AccountLimitTypeDef
    AccountUsage: AccountUsageTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetFunctionCodeSigningConfigResponseTypeDef(TypedDict):
    CodeSigningConfigArn: str
    FunctionName: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetFunctionConcurrencyResponseTypeDef(TypedDict):
    ReservedConcurrentExecutions: int
    ResponseMetadata: ResponseMetadataTypeDef


class GetFunctionRecursionConfigResponseTypeDef(TypedDict):
    RecursiveLoop: RecursiveLoopType
    ResponseMetadata: ResponseMetadataTypeDef


class GetLayerResponseTypeDef(TypedDict):
    LayerName: str
    LayerArn: str
    Description: str
    State: LayerStateType
    LastModified: str
    StateReason: str
    StateReasonCode: Literal["InternalError"]
    LastUpdateStatus: LastUpdateStatusType
    LastUpdateStatusReason: str
    LastUpdateStatusReasonCode: Literal["InternalError"]
    ResponseMetadata: ResponseMetadataTypeDef


class GetLayerVersionPolicyResponseTypeDef(TypedDict):
    Policy: str
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetPolicyResponseTypeDef(TypedDict):
    Policy: str
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetProvisionedConcurrencyConfigResponseTypeDef(TypedDict):
    RequestedProvisionedConcurrentExecutions: int
    AvailableProvisionedConcurrentExecutions: int
    AllocatedProvisionedConcurrentExecutions: int
    Status: ProvisionedConcurrencyStatusEnumType
    StatusReason: str
    LastModified: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetResourcePolicyResponseTypeDef(TypedDict):
    Policy: str
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetRuntimeManagementConfigResponseTypeDef(TypedDict):
    UpdateRuntimeOn: UpdateRuntimeOnType
    FunctionArn: str
    RuntimeVersionArn: str
    ResponseMetadata: ResponseMetadataTypeDef


class InvocationResponseTypeDef(TypedDict):
    StatusCode: int
    FunctionError: str
    LogResult: str
    Payload: StreamingBody
    ExecutedVersion: str
    DurableExecutionArn: str
    ResponseMetadata: ResponseMetadataTypeDef


class InvokeAsyncResponseTypeDef(TypedDict):
    Status: int
    ResponseMetadata: ResponseMetadataTypeDef


class ListFunctionsByCodeSigningConfigResponseTypeDef(TypedDict):
    NextMarker: str
    FunctionArns: list[str]
    ResponseMetadata: ResponseMetadataTypeDef


class ListTagsResponseTypeDef(TypedDict):
    Tags: dict[str, str]
    ResponseMetadata: ResponseMetadataTypeDef


class PutFunctionCodeSigningConfigResponseTypeDef(TypedDict):
    CodeSigningConfigArn: str
    FunctionName: str
    ResponseMetadata: ResponseMetadataTypeDef


class PutFunctionRecursionConfigResponseTypeDef(TypedDict):
    RecursiveLoop: RecursiveLoopType
    ResponseMetadata: ResponseMetadataTypeDef


class PutFunctionScalingConfigResponseTypeDef(TypedDict):
    FunctionState: StateType
    ResponseMetadata: ResponseMetadataTypeDef


class PutProvisionedConcurrencyConfigResponseTypeDef(TypedDict):
    RequestedProvisionedConcurrentExecutions: int
    AllocatedProvisionedConcurrentExecutions: int
    AvailableProvisionedConcurrentExecutions: int
    Status: ProvisionedConcurrencyStatusEnumType
    StatusReason: str
    LastModified: str
    ResponseMetadata: ResponseMetadataTypeDef


class PutResourcePolicyResponseTypeDef(TypedDict):
    Policy: str
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class PutRuntimeManagementConfigResponseTypeDef(TypedDict):
    UpdateRuntimeOn: UpdateRuntimeOnType
    FunctionArn: str
    RuntimeVersionArn: str
    ResponseMetadata: ResponseMetadataTypeDef


class StopDurableExecutionResponseTypeDef(TypedDict):
    StopTimestamp: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class StopDurableExecutionsByFunctionResponseTypeDef(TypedDict):
    JobId: str
    JobStatus: DurableExecutionJobStatusType
    JobType: Literal["StopDurableExecutionsByFunction"]
    StartTimestamp: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateLayerResponseTypeDef(TypedDict):
    LayerName: str
    LayerArn: str
    Description: str
    State: LayerStateType
    LastModified: str
    StateReason: str
    StateReasonCode: Literal["InternalError"]
    LastUpdateStatus: LastUpdateStatusType
    LastUpdateStatusReason: str
    LastUpdateStatusReasonCode: Literal["InternalError"]
    ResponseMetadata: ResponseMetadataTypeDef


class AliasConfigurationResponseTypeDef(TypedDict):
    AliasArn: str
    Name: str
    FunctionVersion: str
    Description: str
    RoutingConfig: AliasRoutingConfigurationOutputTypeDef
    RevisionId: str
    ResponseMetadata: ResponseMetadataTypeDef


class AliasConfigurationTypeDef(TypedDict):
    AliasArn: NotRequired[str]
    Name: NotRequired[str]
    FunctionVersion: NotRequired[str]
    Description: NotRequired[str]
    RoutingConfig: NotRequired[AliasRoutingConfigurationOutputTypeDef]
    RevisionId: NotRequired[str]


AliasRoutingConfigurationUnionTypeDef = Union[
    AliasRoutingConfigurationTypeDef, AliasRoutingConfigurationOutputTypeDef
]
AllowedPublishersUnionTypeDef = Union[AllowedPublishersTypeDef, AllowedPublishersOutputTypeDef]


class FunctionCodeTypeDef(TypedDict):
    ZipFile: NotRequired[BlobTypeDef]
    S3Bucket: NotRequired[str]
    S3Key: NotRequired[str]
    S3ObjectVersion: NotRequired[str]
    S3ObjectStorageMode: NotRequired[S3ObjectStorageModeType]
    ImageUri: NotRequired[str]
    SourceKMSKeyArn: NotRequired[str]


class InvocationRequestTypeDef(TypedDict):
    FunctionName: str
    InvocationType: NotRequired[InvocationTypeType]
    LogType: NotRequired[LogTypeType]
    ClientContext: NotRequired[str]
    DurableExecutionName: NotRequired[str]
    Payload: NotRequired[BlobTypeDef]
    Qualifier: NotRequired[str]
    TenantId: NotRequired[str]


class InvokeAsyncRequestTypeDef(TypedDict):
    FunctionName: str
    InvokeArgs: BlobTypeDef


class InvokeWithResponseStreamRequestTypeDef(TypedDict):
    FunctionName: str
    LogType: NotRequired[LogTypeType]
    ClientContext: NotRequired[str]
    Qualifier: NotRequired[str]
    Payload: NotRequired[BlobTypeDef]
    TenantId: NotRequired[str]
    InvocationType: NotRequired[ResponseStreamingInvocationTypeType]


class LayerVersionContentInputTypeDef(TypedDict):
    S3Bucket: NotRequired[str]
    S3Key: NotRequired[str]
    S3ObjectVersion: NotRequired[str]
    S3ObjectStorageMode: NotRequired[S3ObjectStorageModeType]
    ZipFile: NotRequired[BlobTypeDef]


class SendDurableExecutionCallbackSuccessRequestTypeDef(TypedDict):
    CallbackId: str
    Result: NotRequired[BlobTypeDef]


class UpdateFunctionCodeRequestTypeDef(TypedDict):
    FunctionName: str
    ZipFile: NotRequired[BlobTypeDef]
    S3Bucket: NotRequired[str]
    S3Key: NotRequired[str]
    S3ObjectVersion: NotRequired[str]
    S3ObjectStorageMode: NotRequired[S3ObjectStorageModeType]
    ImageUri: NotRequired[str]
    Architectures: NotRequired[Sequence[ArchitectureType]]
    Publish: NotRequired[bool]
    PublishTo: NotRequired[Literal["LATEST_PUBLISHED"]]
    DryRun: NotRequired[bool]
    RevisionId: NotRequired[str]
    SourceKMSKeyArn: NotRequired[str]


class CallbackDetailsTypeDef(TypedDict):
    CallbackId: NotRequired[str]
    Result: NotRequired[str]
    Error: NotRequired[ErrorObjectOutputTypeDef]


class ChainedInvokeDetailsTypeDef(TypedDict):
    Result: NotRequired[str]
    Error: NotRequired[ErrorObjectOutputTypeDef]


class ContextDetailsTypeDef(TypedDict):
    ReplayChildren: NotRequired[bool]
    Result: NotRequired[str]
    Error: NotRequired[ErrorObjectOutputTypeDef]


class EventErrorTypeDef(TypedDict):
    Payload: NotRequired[ErrorObjectOutputTypeDef]
    Truncated: NotRequired[bool]


class StepDetailsTypeDef(TypedDict):
    Attempt: NotRequired[int]
    NextAttemptTimestamp: NotRequired[datetime]
    Result: NotRequired[str]
    Error: NotRequired[ErrorObjectOutputTypeDef]


class CallbackSucceededDetailsTypeDef(TypedDict):
    Result: EventResultTypeDef


class ChainedInvokeSucceededDetailsTypeDef(TypedDict):
    Result: EventResultTypeDef


class ContextSucceededDetailsTypeDef(TypedDict):
    Result: EventResultTypeDef


class ExecutionSucceededDetailsTypeDef(TypedDict):
    Result: EventResultTypeDef


class CapacityProviderConfigTypeDef(TypedDict):
    LambdaManagedInstancesCapacityProviderConfig: (
        LambdaManagedInstancesCapacityProviderConfigTypeDef
    )


class CapacityProviderTelemetryConfigTypeDef(TypedDict):
    LoggingConfig: NotRequired[CapacityProviderLoggingConfigTypeDef]


class CapacityProviderScalingConfigOutputTypeDef(TypedDict):
    MaxVCpuCount: NotRequired[int]
    ScalingMode: NotRequired[CapacityProviderScalingModeType]
    ScalingPolicies: NotRequired[list[TargetTrackingScalingPolicyTypeDef]]


class CapacityProviderScalingConfigTypeDef(TypedDict):
    MaxVCpuCount: NotRequired[int]
    ScalingMode: NotRequired[CapacityProviderScalingModeType]
    ScalingPolicies: NotRequired[Sequence[TargetTrackingScalingPolicyTypeDef]]


CapacityProviderVpcConfigUnionTypeDef = Union[
    CapacityProviderVpcConfigTypeDef, CapacityProviderVpcConfigOutputTypeDef
]


class ChainedInvokeStartedDetailsTypeDef(TypedDict):
    FunctionName: str
    TenantId: NotRequired[str]
    Input: NotRequired[EventInputTypeDef]
    ExecutedVersion: NotRequired[str]
    DurableExecutionArn: NotRequired[str]


class ExecutionStartedDetailsTypeDef(TypedDict):
    Input: EventInputTypeDef
    ExecutionTimeout: int


class CodeSigningConfigTypeDef(TypedDict):
    CodeSigningConfigId: str
    CodeSigningConfigArn: str
    AllowedPublishers: AllowedPublishersOutputTypeDef
    CodeSigningPolicies: CodeSigningPoliciesTypeDef
    LastModified: str
    Description: NotRequired[str]


class CreateFunctionUrlConfigResponseTypeDef(TypedDict):
    FunctionUrl: str
    FunctionArn: str
    AuthType: FunctionUrlAuthTypeType
    Cors: CorsOutputTypeDef
    CreationTime: str
    InvokeMode: InvokeModeType
    ResponseMetadata: ResponseMetadataTypeDef


class FunctionUrlConfigTypeDef(TypedDict):
    FunctionUrl: str
    FunctionArn: str
    CreationTime: str
    LastModifiedTime: str
    AuthType: FunctionUrlAuthTypeType
    Cors: NotRequired[CorsOutputTypeDef]
    InvokeMode: NotRequired[InvokeModeType]


class GetFunctionUrlConfigResponseTypeDef(TypedDict):
    FunctionUrl: str
    FunctionArn: str
    AuthType: FunctionUrlAuthTypeType
    Cors: CorsOutputTypeDef
    CreationTime: str
    LastModifiedTime: str
    InvokeMode: InvokeModeType
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateFunctionUrlConfigResponseTypeDef(TypedDict):
    FunctionUrl: str
    FunctionArn: str
    AuthType: FunctionUrlAuthTypeType
    Cors: CorsOutputTypeDef
    CreationTime: str
    LastModifiedTime: str
    InvokeMode: InvokeModeType
    ResponseMetadata: ResponseMetadataTypeDef


CorsUnionTypeDef = Union[CorsTypeDef, CorsOutputTypeDef]


class ListDurableExecutionsByFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    DurableExecutionName: NotRequired[str]
    Statuses: NotRequired[Sequence[ExecutionStatusType]]
    StartedAfter: NotRequired[TimestampTypeDef]
    StartedBefore: NotRequired[TimestampTypeDef]
    ReverseOrder: NotRequired[bool]
    Marker: NotRequired[str]
    MaxItems: NotRequired[int]


class StopDurableExecutionsByFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    ExecutionStatuses: Sequence[StopDurableExecutionsByFunctionStatusFilterType]
    Qualifier: NotRequired[str]
    StartedBefore: NotRequired[TimestampTypeDef]
    StopReason: NotRequired[str]
    DryRun: NotRequired[bool]


class DestinationConfigTypeDef(TypedDict):
    OnSuccess: NotRequired[OnSuccessTypeDef]
    OnFailure: NotRequired[OnFailureTypeDef]


class ListDurableExecutionJobsResponseTypeDef(TypedDict):
    Jobs: list[DurableExecutionJobTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class EnvironmentResponseTypeDef(TypedDict):
    Variables: NotRequired[dict[str, str]]
    Error: NotRequired[EnvironmentErrorTypeDef]


ErrorObjectUnionTypeDef = Union[ErrorObjectTypeDef, ErrorObjectOutputTypeDef]


class ExecutionPausedDetailsTypeDef(TypedDict):
    PauseRequestTimestamp: datetime
    ExecutionTimeoutPaused: bool
    Reason: NotRequired[EventPauseReasonTypeDef]


class ExecutionResumedDetailsTypeDef(TypedDict):
    ResumeRequestTimestamp: datetime
    Reason: NotRequired[EventResumeReasonTypeDef]


EventSourceMappingMetricsConfigUnionTypeDef = Union[
    EventSourceMappingMetricsConfigTypeDef, EventSourceMappingMetricsConfigOutputTypeDef
]


class ListDurableExecutionsByFunctionResponseTypeDef(TypedDict):
    DurableExecutions: list[ExecutionTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class FileSystemConfigTypeDef(TypedDict):
    Arn: str
    LocalMountPath: str
    S3FilesConfig: NotRequired[S3FilesConfigTypeDef]


class FilterCriteriaOutputTypeDef(TypedDict):
    Filters: NotRequired[list[FilterTypeDef]]


class FilterCriteriaTypeDef(TypedDict):
    Filters: NotRequired[Sequence[FilterTypeDef]]


class FunctionCodeLocationTypeDef(TypedDict):
    RepositoryType: NotRequired[str]
    Location: NotRequired[str]
    ImageUri: NotRequired[str]
    ResolvedImageUri: NotRequired[str]
    ResolvedS3Object: NotRequired[ResolvedS3ObjectTypeDef]
    SourceKMSKeyArn: NotRequired[str]
    Error: NotRequired[FunctionCodeLocationErrorTypeDef]


class LayerVersionContentOutputTypeDef(TypedDict):
    Location: NotRequired[str]
    CodeSha256: NotRequired[str]
    CodeSize: NotRequired[int]
    SigningProfileVersionArn: NotRequired[str]
    SigningJobArn: NotRequired[str]
    ResolvedS3Object: NotRequired[ResolvedS3ObjectTypeDef]


class GetFunctionScalingConfigResponseTypeDef(TypedDict):
    FunctionArn: str
    AppliedFunctionScalingConfig: FunctionScalingConfigTypeDef
    RequestedFunctionScalingConfig: FunctionScalingConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class PutFunctionScalingConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: str
    FunctionScalingConfig: NotRequired[FunctionScalingConfigTypeDef]


class ListFunctionVersionsByCapacityProviderResponseTypeDef(TypedDict):
    CapacityProviderArn: str
    FunctionVersions: list[FunctionVersionsByCapacityProviderListItemTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class GetDurableExecutionHistoryRequestPaginateTypeDef(TypedDict):
    DurableExecutionArn: str
    IncludeExecutionData: NotRequired[bool]
    ReverseOrder: NotRequired[bool]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class GetDurableExecutionStateRequestPaginateTypeDef(TypedDict):
    DurableExecutionArn: str
    CheckpointToken: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListAliasesRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    FunctionVersion: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListCapacityProvidersRequestPaginateTypeDef(TypedDict):
    State: NotRequired[CapacityProviderStateType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListCodeSigningConfigsRequestPaginateTypeDef(TypedDict):
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListDurableExecutionJobsRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    JobStatuses: NotRequired[Sequence[DurableExecutionJobStatusType]]
    JobType: NotRequired[Literal["StopDurableExecutionsByFunction"]]
    DryRun: NotRequired[bool]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListDurableExecutionsByFunctionRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    DurableExecutionName: NotRequired[str]
    Statuses: NotRequired[Sequence[ExecutionStatusType]]
    StartedAfter: NotRequired[TimestampTypeDef]
    StartedBefore: NotRequired[TimestampTypeDef]
    ReverseOrder: NotRequired[bool]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListEventSourceMappingsRequestPaginateTypeDef(TypedDict):
    EventSourceArn: NotRequired[str]
    FunctionName: NotRequired[str]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListFunctionEventInvokeConfigsRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListFunctionUrlConfigsRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListFunctionVersionsByCapacityProviderRequestPaginateTypeDef(TypedDict):
    CapacityProviderName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListFunctionsByCodeSigningConfigRequestPaginateTypeDef(TypedDict):
    CodeSigningConfigArn: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListFunctionsRequestPaginateTypeDef(TypedDict):
    MasterRegion: NotRequired[str]
    FunctionVersion: NotRequired[Literal["ALL"]]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListLayerVersionsRequestPaginateTypeDef(TypedDict):
    LayerName: str
    CompatibleArchitecture: NotRequired[ArchitectureType]
    CompatibleRuntime: NotRequired[RuntimeType]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListLayersRequestPaginateTypeDef(TypedDict):
    CompatibleArchitecture: NotRequired[ArchitectureType]
    CompatibleRuntime: NotRequired[RuntimeType]
    States: NotRequired[Sequence[LayerStateFilterType]]
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListProvisionedConcurrencyConfigsRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class ListVersionsByFunctionRequestPaginateTypeDef(TypedDict):
    FunctionName: str
    PaginationConfig: NotRequired[PaginatorConfigTypeDef]


class GetDurableExecutionJobResponseTypeDef(TypedDict):
    JobId: str
    JobStatus: DurableExecutionJobStatusType
    JobType: Literal["StopDurableExecutionsByFunction"]
    StartTimestamp: datetime
    EndTimestamp: datetime
    FailureReason: str
    StopDurableExecutionsByFunctionDetails: StopDurableExecutionsByFunctionDetailsTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetDurableExecutionResponseTypeDef(TypedDict):
    DurableExecutionArn: str
    DurableExecutionName: str
    FunctionArn: str
    InputPayload: str
    Result: str
    Error: ErrorObjectOutputTypeDef
    StartTimestamp: datetime
    Status: ExecutionStatusType
    EndTimestamp: datetime
    Version: str
    TraceHeader: TraceHeaderTypeDef
    ExecutionDataIncluded: bool
    DurableConfig: DurableConfigTypeDef
    PauseDetails: PauseDetailsTypeDef
    ExpectedExecutionTimeoutTimestamp: datetime
    ResponseMetadata: ResponseMetadataTypeDef


class GetFunctionConfigurationRequestWaitExtraExtraTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetFunctionConfigurationRequestWaitExtraTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetFunctionConfigurationRequestWaitTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetFunctionRequestWaitExtraExtraTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetFunctionRequestWaitExtraTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetFunctionRequestWaitTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetLayerRequestWaitExtraTypeDef(TypedDict):
    LayerName: str
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class GetLayerRequestWaitTypeDef(TypedDict):
    LayerName: str
    WaiterConfig: NotRequired[WaiterConfigTypeDef]


class ImageConfigResponseTypeDef(TypedDict):
    ImageConfig: NotRequired[ImageConfigOutputTypeDef]
    Error: NotRequired[ImageConfigErrorTypeDef]


ImageConfigUnionTypeDef = Union[ImageConfigTypeDef, ImageConfigOutputTypeDef]
InstanceRequirementsUnionTypeDef = Union[
    InstanceRequirementsTypeDef, InstanceRequirementsOutputTypeDef
]


class InvokeWithResponseStreamResponseEventTypeDef(TypedDict):
    PayloadChunk: NotRequired[InvokeResponseStreamUpdateTypeDef]
    InvokeComplete: NotRequired[InvokeWithResponseStreamCompleteEventTypeDef]


class KafkaSchemaRegistryConfigOutputTypeDef(TypedDict):
    SchemaRegistryURI: NotRequired[str]
    EventRecordFormat: NotRequired[SchemaRegistryEventRecordFormatType]
    AccessConfigs: NotRequired[list[KafkaSchemaRegistryAccessConfigTypeDef]]
    SchemaValidationConfigs: NotRequired[list[KafkaSchemaValidationConfigTypeDef]]


class KafkaSchemaRegistryConfigTypeDef(TypedDict):
    SchemaRegistryURI: NotRequired[str]
    EventRecordFormat: NotRequired[SchemaRegistryEventRecordFormatType]
    AccessConfigs: NotRequired[Sequence[KafkaSchemaRegistryAccessConfigTypeDef]]
    SchemaValidationConfigs: NotRequired[Sequence[KafkaSchemaValidationConfigTypeDef]]


class LayersListItemTypeDef(TypedDict):
    LayerName: NotRequired[str]
    LayerArn: NotRequired[str]
    Description: NotRequired[str]
    State: NotRequired[LayerStateType]
    LatestMatchingVersion: NotRequired[LayerVersionsListItemTypeDef]


class ListLayerVersionsResponseTypeDef(TypedDict):
    NextMarker: str
    LayerVersions: list[LayerVersionsListItemTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class ListProvisionedConcurrencyConfigsResponseTypeDef(TypedDict):
    ProvisionedConcurrencyConfigs: list[ProvisionedConcurrencyConfigListItemTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


PropagateTagsUnionTypeDef = Union[PropagateTagsTypeDef, PropagateTagsOutputTypeDef]


class StepSucceededDetailsTypeDef(TypedDict):
    Result: EventResultTypeDef
    RetryDetails: RetryDetailsTypeDef


class RuntimeVersionConfigTypeDef(TypedDict):
    RuntimeVersionArn: NotRequired[str]
    Error: NotRequired[RuntimeVersionErrorTypeDef]


SelfManagedEventSourceUnionTypeDef = Union[
    SelfManagedEventSourceTypeDef, SelfManagedEventSourceOutputTypeDef
]


class ListAliasesResponseTypeDef(TypedDict):
    NextMarker: str
    Aliases: list[AliasConfigurationTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class CreateAliasRequestTypeDef(TypedDict):
    FunctionName: str
    Name: str
    FunctionVersion: str
    Description: NotRequired[str]
    RoutingConfig: NotRequired[AliasRoutingConfigurationUnionTypeDef]


class UpdateAliasRequestTypeDef(TypedDict):
    FunctionName: str
    Name: str
    FunctionVersion: NotRequired[str]
    Description: NotRequired[str]
    RoutingConfig: NotRequired[AliasRoutingConfigurationUnionTypeDef]
    RevisionId: NotRequired[str]


class CreateCodeSigningConfigRequestTypeDef(TypedDict):
    AllowedPublishers: AllowedPublishersUnionTypeDef
    Description: NotRequired[str]
    CodeSigningPolicies: NotRequired[CodeSigningPoliciesTypeDef]
    Tags: NotRequired[Mapping[str, str]]


class UpdateCodeSigningConfigRequestTypeDef(TypedDict):
    CodeSigningConfigArn: str
    Description: NotRequired[str]
    AllowedPublishers: NotRequired[AllowedPublishersUnionTypeDef]
    CodeSigningPolicies: NotRequired[CodeSigningPoliciesTypeDef]


class PublishLayerVersionRequestTypeDef(TypedDict):
    LayerName: str
    Content: LayerVersionContentInputTypeDef
    Description: NotRequired[str]
    CompatibleArchitectures: NotRequired[Sequence[ArchitectureType]]
    CompatibleRuntimes: NotRequired[Sequence[RuntimeType]]
    LicenseInfo: NotRequired[str]


class CallbackFailedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class CallbackTimedOutDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ChainedInvokeFailedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ChainedInvokeStoppedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ChainedInvokeTimedOutDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ContextFailedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ExecutionFailedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ExecutionStoppedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef


class ExecutionTimedOutDetailsTypeDef(TypedDict):
    Error: NotRequired[EventErrorTypeDef]


class InvocationCompletedDetailsTypeDef(TypedDict):
    StartTimestamp: datetime
    EndTimestamp: datetime
    RequestId: str
    Error: NotRequired[EventErrorTypeDef]


class StepFailedDetailsTypeDef(TypedDict):
    Error: EventErrorTypeDef
    RetryDetails: RetryDetailsTypeDef


class WaitCancelledDetailsTypeDef(TypedDict):
    Error: NotRequired[EventErrorTypeDef]


OperationTypeDef = TypedDict(
    "OperationTypeDef",
    {
        "Id": str,
        "Type": OperationTypeType,
        "StartTimestamp": datetime,
        "Status": OperationStatusType,
        "ParentId": NotRequired[str],
        "Name": NotRequired[str],
        "SubType": NotRequired[str],
        "EndTimestamp": NotRequired[datetime],
        "ExecutionDetails": NotRequired[ExecutionDetailsTypeDef],
        "ContextDetails": NotRequired[ContextDetailsTypeDef],
        "StepDetails": NotRequired[StepDetailsTypeDef],
        "WaitDetails": NotRequired[WaitDetailsTypeDef],
        "CallbackDetails": NotRequired[CallbackDetailsTypeDef],
        "ChainedInvokeDetails": NotRequired[ChainedInvokeDetailsTypeDef],
    },
)


class CapacityProviderTypeDef(TypedDict):
    CapacityProviderArn: str
    State: CapacityProviderStateType
    VpcConfig: CapacityProviderVpcConfigOutputTypeDef
    PermissionsConfig: CapacityProviderPermissionsConfigTypeDef
    InstanceRequirements: NotRequired[InstanceRequirementsOutputTypeDef]
    CapacityProviderScalingConfig: NotRequired[CapacityProviderScalingConfigOutputTypeDef]
    KmsKeyArn: NotRequired[str]
    LastModified: NotRequired[str]
    PropagateTags: NotRequired[PropagateTagsOutputTypeDef]
    TelemetryConfig: NotRequired[CapacityProviderTelemetryConfigTypeDef]


CapacityProviderScalingConfigUnionTypeDef = Union[
    CapacityProviderScalingConfigTypeDef, CapacityProviderScalingConfigOutputTypeDef
]


class CreateCodeSigningConfigResponseTypeDef(TypedDict):
    CodeSigningConfig: CodeSigningConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetCodeSigningConfigResponseTypeDef(TypedDict):
    CodeSigningConfig: CodeSigningConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListCodeSigningConfigsResponseTypeDef(TypedDict):
    NextMarker: str
    CodeSigningConfigs: list[CodeSigningConfigTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateCodeSigningConfigResponseTypeDef(TypedDict):
    CodeSigningConfig: CodeSigningConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListFunctionUrlConfigsResponseTypeDef(TypedDict):
    FunctionUrlConfigs: list[FunctionUrlConfigTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateFunctionUrlConfigRequestTypeDef(TypedDict):
    FunctionName: str
    AuthType: FunctionUrlAuthTypeType
    Qualifier: NotRequired[str]
    Cors: NotRequired[CorsUnionTypeDef]
    InvokeMode: NotRequired[InvokeModeType]


class UpdateFunctionUrlConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    AuthType: NotRequired[FunctionUrlAuthTypeType]
    Cors: NotRequired[CorsUnionTypeDef]
    InvokeMode: NotRequired[InvokeModeType]


class FunctionEventInvokeConfigResponseTypeDef(TypedDict):
    LastModified: datetime
    FunctionArn: str
    MaximumRetryAttempts: int
    MaximumEventAgeInSeconds: int
    DestinationConfig: DestinationConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class FunctionEventInvokeConfigTypeDef(TypedDict):
    LastModified: NotRequired[datetime]
    FunctionArn: NotRequired[str]
    MaximumRetryAttempts: NotRequired[int]
    MaximumEventAgeInSeconds: NotRequired[int]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]


class PutFunctionEventInvokeConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    MaximumRetryAttempts: NotRequired[int]
    MaximumEventAgeInSeconds: NotRequired[int]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]


class UpdateFunctionEventInvokeConfigRequestTypeDef(TypedDict):
    FunctionName: str
    Qualifier: NotRequired[str]
    MaximumRetryAttempts: NotRequired[int]
    MaximumEventAgeInSeconds: NotRequired[int]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]


OperationUpdateTypeDef = TypedDict(
    "OperationUpdateTypeDef",
    {
        "Id": str,
        "Type": OperationTypeType,
        "Action": OperationActionType,
        "ParentId": NotRequired[str],
        "Name": NotRequired[str],
        "SubType": NotRequired[str],
        "Payload": NotRequired[str],
        "Error": NotRequired[ErrorObjectUnionTypeDef],
        "ContextOptions": NotRequired[ContextOptionsTypeDef],
        "StepOptions": NotRequired[StepOptionsTypeDef],
        "WaitOptions": NotRequired[WaitOptionsTypeDef],
        "CallbackOptions": NotRequired[CallbackOptionsTypeDef],
        "ChainedInvokeOptions": NotRequired[ChainedInvokeOptionsTypeDef],
    },
)


class SendDurableExecutionCallbackFailureRequestTypeDef(TypedDict):
    CallbackId: str
    Error: NotRequired[ErrorObjectUnionTypeDef]


class StopDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    Error: NotRequired[ErrorObjectUnionTypeDef]


FilterCriteriaUnionTypeDef = Union[FilterCriteriaTypeDef, FilterCriteriaOutputTypeDef]


class GetLayerVersionResponseTypeDef(TypedDict):
    Content: LayerVersionContentOutputTypeDef
    LayerArn: str
    LayerVersionArn: str
    Description: str
    CreatedDate: str
    Version: int
    CompatibleArchitectures: list[ArchitectureType]
    CompatibleRuntimes: list[RuntimeType]
    LicenseInfo: str
    ResponseMetadata: ResponseMetadataTypeDef


class PublishLayerVersionResponseTypeDef(TypedDict):
    Content: LayerVersionContentOutputTypeDef
    LayerArn: str
    LayerVersionArn: str
    Description: str
    CreatedDate: str
    Version: int
    CompatibleArchitectures: list[ArchitectureType]
    CompatibleRuntimes: list[RuntimeType]
    LicenseInfo: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateFunctionRequestTypeDef(TypedDict):
    FunctionName: str
    Role: str
    Code: FunctionCodeTypeDef
    Runtime: NotRequired[RuntimeType]
    Handler: NotRequired[str]
    Description: NotRequired[str]
    Timeout: NotRequired[int]
    MemorySize: NotRequired[int]
    Publish: NotRequired[bool]
    PublishTo: NotRequired[Literal["LATEST_PUBLISHED"]]
    VpcConfig: NotRequired[VpcConfigTypeDef]
    PackageType: NotRequired[PackageTypeType]
    DeadLetterConfig: NotRequired[DeadLetterConfigTypeDef]
    Environment: NotRequired[EnvironmentTypeDef]
    KMSKeyArn: NotRequired[str]
    TracingConfig: NotRequired[TracingConfigTypeDef]
    Tags: NotRequired[Mapping[str, str]]
    Layers: NotRequired[Sequence[str]]
    FileSystemConfigs: NotRequired[Sequence[FileSystemConfigTypeDef]]
    CodeSigningConfigArn: NotRequired[str]
    ImageConfig: NotRequired[ImageConfigUnionTypeDef]
    Architectures: NotRequired[Sequence[ArchitectureType]]
    EphemeralStorage: NotRequired[EphemeralStorageTypeDef]
    SnapStart: NotRequired[SnapStartTypeDef]
    LoggingConfig: NotRequired[LoggingConfigTypeDef]
    TenancyConfig: NotRequired[TenancyConfigTypeDef]
    CapacityProviderConfig: NotRequired[CapacityProviderConfigTypeDef]
    DurableConfig: NotRequired[DurableConfigTypeDef]
    RuntimeConfig: NotRequired[FunctionRuntimeConfigTypeDef]
    AcceleratorConfig: NotRequired[AcceleratorConfigTypeDef]


class UpdateFunctionConfigurationRequestTypeDef(TypedDict):
    FunctionName: str
    Role: NotRequired[str]
    Handler: NotRequired[str]
    Description: NotRequired[str]
    Timeout: NotRequired[int]
    MemorySize: NotRequired[int]
    VpcConfig: NotRequired[VpcConfigTypeDef]
    Environment: NotRequired[EnvironmentTypeDef]
    Runtime: NotRequired[RuntimeType]
    DeadLetterConfig: NotRequired[DeadLetterConfigTypeDef]
    KMSKeyArn: NotRequired[str]
    TracingConfig: NotRequired[TracingConfigTypeDef]
    RevisionId: NotRequired[str]
    Layers: NotRequired[Sequence[str]]
    FileSystemConfigs: NotRequired[Sequence[FileSystemConfigTypeDef]]
    ImageConfig: NotRequired[ImageConfigUnionTypeDef]
    EphemeralStorage: NotRequired[EphemeralStorageTypeDef]
    SnapStart: NotRequired[SnapStartTypeDef]
    LoggingConfig: NotRequired[LoggingConfigTypeDef]
    CapacityProviderConfig: NotRequired[CapacityProviderConfigTypeDef]
    DurableConfig: NotRequired[DurableConfigTypeDef]
    RuntimeConfig: NotRequired[FunctionRuntimeConfigTypeDef]
    AcceleratorConfig: NotRequired[AcceleratorConfigTypeDef]


class InvokeWithResponseStreamResponseTypeDef(TypedDict):
    StatusCode: int
    ExecutedVersion: str
    EventStream: EventStream[InvokeWithResponseStreamResponseEventTypeDef]
    ResponseStreamContentType: str
    ResponseMetadata: ResponseMetadataTypeDef


class AmazonManagedKafkaEventSourceConfigOutputTypeDef(TypedDict):
    ConsumerGroupId: NotRequired[str]
    SchemaRegistryConfig: NotRequired[KafkaSchemaRegistryConfigOutputTypeDef]


class SelfManagedKafkaEventSourceConfigOutputTypeDef(TypedDict):
    ConsumerGroupId: NotRequired[str]
    SchemaRegistryConfig: NotRequired[KafkaSchemaRegistryConfigOutputTypeDef]
    ConsumptionMode: NotRequired[KafkaEventSourceMappingConsumptionModeType]


class AmazonManagedKafkaEventSourceConfigTypeDef(TypedDict):
    ConsumerGroupId: NotRequired[str]
    SchemaRegistryConfig: NotRequired[KafkaSchemaRegistryConfigTypeDef]


class SelfManagedKafkaEventSourceConfigTypeDef(TypedDict):
    ConsumerGroupId: NotRequired[str]
    SchemaRegistryConfig: NotRequired[KafkaSchemaRegistryConfigTypeDef]
    ConsumptionMode: NotRequired[KafkaEventSourceMappingConsumptionModeType]


class ListLayersResponseTypeDef(TypedDict):
    NextMarker: str
    Layers: list[LayersListItemTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class FunctionConfigurationResponseTypeDef(TypedDict):
    FunctionName: str
    FunctionArn: str
    Runtime: RuntimeType
    Role: str
    Handler: str
    CodeSize: int
    Description: str
    Timeout: int
    MemorySize: int
    LastModified: str
    CodeSha256: str
    Version: str
    VpcConfig: VpcConfigResponseTypeDef
    DeadLetterConfig: DeadLetterConfigTypeDef
    Environment: EnvironmentResponseTypeDef
    KMSKeyArn: str
    TracingConfig: TracingConfigResponseTypeDef
    MasterArn: str
    RevisionId: str
    Layers: list[LayerTypeDef]
    State: StateType
    StateReason: str
    StateReasonCode: StateReasonCodeType
    LastUpdateStatus: LastUpdateStatusType
    LastUpdateStatusReason: str
    LastUpdateStatusReasonCode: LastUpdateStatusReasonCodeType
    FileSystemConfigs: list[FileSystemConfigTypeDef]
    SigningProfileVersionArn: str
    SigningJobArn: str
    PackageType: PackageTypeType
    ImageConfigResponse: ImageConfigResponseTypeDef
    Architectures: list[ArchitectureType]
    EphemeralStorage: EphemeralStorageTypeDef
    SnapStart: SnapStartResponseTypeDef
    RuntimeVersionConfig: RuntimeVersionConfigTypeDef
    LoggingConfig: LoggingConfigTypeDef
    TenancyConfig: TenancyConfigTypeDef
    CapacityProviderConfig: CapacityProviderConfigTypeDef
    ConfigSha256: str
    DurableConfig: DurableConfigTypeDef
    RuntimeConfig: FunctionRuntimeConfigTypeDef
    AcceleratorConfig: AcceleratorConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class FunctionConfigurationTypeDef(TypedDict):
    FunctionName: NotRequired[str]
    FunctionArn: NotRequired[str]
    Runtime: NotRequired[RuntimeType]
    Role: NotRequired[str]
    Handler: NotRequired[str]
    CodeSize: NotRequired[int]
    Description: NotRequired[str]
    Timeout: NotRequired[int]
    MemorySize: NotRequired[int]
    LastModified: NotRequired[str]
    CodeSha256: NotRequired[str]
    Version: NotRequired[str]
    VpcConfig: NotRequired[VpcConfigResponseTypeDef]
    DeadLetterConfig: NotRequired[DeadLetterConfigTypeDef]
    Environment: NotRequired[EnvironmentResponseTypeDef]
    KMSKeyArn: NotRequired[str]
    TracingConfig: NotRequired[TracingConfigResponseTypeDef]
    MasterArn: NotRequired[str]
    RevisionId: NotRequired[str]
    Layers: NotRequired[list[LayerTypeDef]]
    State: NotRequired[StateType]
    StateReason: NotRequired[str]
    StateReasonCode: NotRequired[StateReasonCodeType]
    LastUpdateStatus: NotRequired[LastUpdateStatusType]
    LastUpdateStatusReason: NotRequired[str]
    LastUpdateStatusReasonCode: NotRequired[LastUpdateStatusReasonCodeType]
    FileSystemConfigs: NotRequired[list[FileSystemConfigTypeDef]]
    SigningProfileVersionArn: NotRequired[str]
    SigningJobArn: NotRequired[str]
    PackageType: NotRequired[PackageTypeType]
    ImageConfigResponse: NotRequired[ImageConfigResponseTypeDef]
    Architectures: NotRequired[list[ArchitectureType]]
    EphemeralStorage: NotRequired[EphemeralStorageTypeDef]
    SnapStart: NotRequired[SnapStartResponseTypeDef]
    RuntimeVersionConfig: NotRequired[RuntimeVersionConfigTypeDef]
    LoggingConfig: NotRequired[LoggingConfigTypeDef]
    TenancyConfig: NotRequired[TenancyConfigTypeDef]
    CapacityProviderConfig: NotRequired[CapacityProviderConfigTypeDef]
    ConfigSha256: NotRequired[str]
    DurableConfig: NotRequired[DurableConfigTypeDef]
    RuntimeConfig: NotRequired[FunctionRuntimeConfigTypeDef]
    AcceleratorConfig: NotRequired[AcceleratorConfigTypeDef]


class EventTypeDef(TypedDict):
    EventType: NotRequired[EventTypeType]
    SubType: NotRequired[str]
    EventId: NotRequired[int]
    Id: NotRequired[str]
    Name: NotRequired[str]
    EventTimestamp: NotRequired[datetime]
    ParentId: NotRequired[str]
    ExecutionStartedDetails: NotRequired[ExecutionStartedDetailsTypeDef]
    ExecutionSucceededDetails: NotRequired[ExecutionSucceededDetailsTypeDef]
    ExecutionFailedDetails: NotRequired[ExecutionFailedDetailsTypeDef]
    ExecutionTimedOutDetails: NotRequired[ExecutionTimedOutDetailsTypeDef]
    ExecutionStoppedDetails: NotRequired[ExecutionStoppedDetailsTypeDef]
    ContextStartedDetails: NotRequired[dict[str, Any]]
    ContextSucceededDetails: NotRequired[ContextSucceededDetailsTypeDef]
    ContextFailedDetails: NotRequired[ContextFailedDetailsTypeDef]
    WaitStartedDetails: NotRequired[WaitStartedDetailsTypeDef]
    WaitSucceededDetails: NotRequired[WaitSucceededDetailsTypeDef]
    WaitCancelledDetails: NotRequired[WaitCancelledDetailsTypeDef]
    StepStartedDetails: NotRequired[dict[str, Any]]
    StepSucceededDetails: NotRequired[StepSucceededDetailsTypeDef]
    StepFailedDetails: NotRequired[StepFailedDetailsTypeDef]
    ChainedInvokeStartedDetails: NotRequired[ChainedInvokeStartedDetailsTypeDef]
    ChainedInvokeSucceededDetails: NotRequired[ChainedInvokeSucceededDetailsTypeDef]
    ChainedInvokeFailedDetails: NotRequired[ChainedInvokeFailedDetailsTypeDef]
    ChainedInvokeTimedOutDetails: NotRequired[ChainedInvokeTimedOutDetailsTypeDef]
    ChainedInvokeStoppedDetails: NotRequired[ChainedInvokeStoppedDetailsTypeDef]
    CallbackStartedDetails: NotRequired[CallbackStartedDetailsTypeDef]
    CallbackSucceededDetails: NotRequired[CallbackSucceededDetailsTypeDef]
    CallbackFailedDetails: NotRequired[CallbackFailedDetailsTypeDef]
    CallbackTimedOutDetails: NotRequired[CallbackTimedOutDetailsTypeDef]
    InvocationCompletedDetails: NotRequired[InvocationCompletedDetailsTypeDef]
    ExecutionPausedDetails: NotRequired[ExecutionPausedDetailsTypeDef]
    ExecutionResumedDetails: NotRequired[ExecutionResumedDetailsTypeDef]


class CheckpointUpdatedExecutionStateTypeDef(TypedDict):
    Operations: NotRequired[list[OperationTypeDef]]
    NextMarker: NotRequired[str]


class GetDurableExecutionStateResponseTypeDef(TypedDict):
    Operations: list[OperationTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CreateCapacityProviderResponseTypeDef(TypedDict):
    CapacityProvider: CapacityProviderTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class DeleteCapacityProviderResponseTypeDef(TypedDict):
    CapacityProvider: CapacityProviderTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class GetCapacityProviderResponseTypeDef(TypedDict):
    CapacityProvider: CapacityProviderTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListCapacityProvidersResponseTypeDef(TypedDict):
    CapacityProviders: list[CapacityProviderTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class UpdateCapacityProviderResponseTypeDef(TypedDict):
    CapacityProvider: CapacityProviderTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class CreateCapacityProviderRequestTypeDef(TypedDict):
    CapacityProviderName: str
    VpcConfig: CapacityProviderVpcConfigUnionTypeDef
    PermissionsConfig: CapacityProviderPermissionsConfigTypeDef
    InstanceRequirements: NotRequired[InstanceRequirementsUnionTypeDef]
    CapacityProviderScalingConfig: NotRequired[CapacityProviderScalingConfigUnionTypeDef]
    KmsKeyArn: NotRequired[str]
    Tags: NotRequired[Mapping[str, str]]
    PropagateTags: NotRequired[PropagateTagsUnionTypeDef]
    TelemetryConfig: NotRequired[CapacityProviderTelemetryConfigTypeDef]


class UpdateCapacityProviderRequestTypeDef(TypedDict):
    CapacityProviderName: str
    CapacityProviderScalingConfig: NotRequired[CapacityProviderScalingConfigUnionTypeDef]
    PropagateTags: NotRequired[PropagateTagsUnionTypeDef]
    TelemetryConfig: NotRequired[CapacityProviderTelemetryConfigTypeDef]


class ListFunctionEventInvokeConfigsResponseTypeDef(TypedDict):
    FunctionEventInvokeConfigs: list[FunctionEventInvokeConfigTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CheckpointDurableExecutionRequestTypeDef(TypedDict):
    DurableExecutionArn: str
    CheckpointToken: str
    Updates: NotRequired[Sequence[OperationUpdateTypeDef]]
    ClientToken: NotRequired[str]


class EventSourceMappingConfigurationResponseTypeDef(TypedDict):
    UUID: str
    StartingPosition: EventSourcePositionType
    StartingPositionTimestamp: datetime
    BatchSize: int
    MaximumBatchingWindowInSeconds: int
    ParallelizationFactor: int
    EventSourceArn: str
    FilterCriteria: FilterCriteriaOutputTypeDef
    FilterCriteriaError: FilterCriteriaErrorTypeDef
    KMSKeyArn: str
    MetricsConfig: EventSourceMappingMetricsConfigOutputTypeDef
    LoggingConfig: EventSourceMappingLoggingConfigTypeDef
    ScalingConfig: ScalingConfigTypeDef
    FunctionArn: str
    LastModified: datetime
    LastProcessingResult: str
    State: str
    StateTransitionReason: str
    DestinationConfig: DestinationConfigTypeDef
    Topics: list[str]
    Queues: list[str]
    SourceAccessConfigurations: list[SourceAccessConfigurationTypeDef]
    SelfManagedEventSource: SelfManagedEventSourceOutputTypeDef
    MaximumRecordAgeInSeconds: int
    BisectBatchOnFunctionError: bool
    MaximumRetryAttempts: int
    TumblingWindowInSeconds: int
    FunctionResponseTypes: list[Literal["ReportBatchItemFailures"]]
    AmazonManagedKafkaEventSourceConfig: AmazonManagedKafkaEventSourceConfigOutputTypeDef
    SelfManagedKafkaEventSourceConfig: SelfManagedKafkaEventSourceConfigOutputTypeDef
    DocumentDBEventSourceConfig: DocumentDBEventSourceConfigTypeDef
    EventSourceMappingArn: str
    ProvisionedPollerConfig: ProvisionedPollerConfigTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class EventSourceMappingConfigurationTypeDef(TypedDict):
    UUID: NotRequired[str]
    StartingPosition: NotRequired[EventSourcePositionType]
    StartingPositionTimestamp: NotRequired[datetime]
    BatchSize: NotRequired[int]
    MaximumBatchingWindowInSeconds: NotRequired[int]
    ParallelizationFactor: NotRequired[int]
    EventSourceArn: NotRequired[str]
    FilterCriteria: NotRequired[FilterCriteriaOutputTypeDef]
    FilterCriteriaError: NotRequired[FilterCriteriaErrorTypeDef]
    KMSKeyArn: NotRequired[str]
    MetricsConfig: NotRequired[EventSourceMappingMetricsConfigOutputTypeDef]
    LoggingConfig: NotRequired[EventSourceMappingLoggingConfigTypeDef]
    ScalingConfig: NotRequired[ScalingConfigTypeDef]
    FunctionArn: NotRequired[str]
    LastModified: NotRequired[datetime]
    LastProcessingResult: NotRequired[str]
    State: NotRequired[str]
    StateTransitionReason: NotRequired[str]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]
    Topics: NotRequired[list[str]]
    Queues: NotRequired[list[str]]
    SourceAccessConfigurations: NotRequired[list[SourceAccessConfigurationTypeDef]]
    SelfManagedEventSource: NotRequired[SelfManagedEventSourceOutputTypeDef]
    MaximumRecordAgeInSeconds: NotRequired[int]
    BisectBatchOnFunctionError: NotRequired[bool]
    MaximumRetryAttempts: NotRequired[int]
    TumblingWindowInSeconds: NotRequired[int]
    FunctionResponseTypes: NotRequired[list[Literal["ReportBatchItemFailures"]]]
    AmazonManagedKafkaEventSourceConfig: NotRequired[
        AmazonManagedKafkaEventSourceConfigOutputTypeDef
    ]
    SelfManagedKafkaEventSourceConfig: NotRequired[SelfManagedKafkaEventSourceConfigOutputTypeDef]
    DocumentDBEventSourceConfig: NotRequired[DocumentDBEventSourceConfigTypeDef]
    EventSourceMappingArn: NotRequired[str]
    ProvisionedPollerConfig: NotRequired[ProvisionedPollerConfigTypeDef]


AmazonManagedKafkaEventSourceConfigUnionTypeDef = Union[
    AmazonManagedKafkaEventSourceConfigTypeDef, AmazonManagedKafkaEventSourceConfigOutputTypeDef
]
SelfManagedKafkaEventSourceConfigUnionTypeDef = Union[
    SelfManagedKafkaEventSourceConfigTypeDef, SelfManagedKafkaEventSourceConfigOutputTypeDef
]


class GetFunctionResponseTypeDef(TypedDict):
    Configuration: FunctionConfigurationTypeDef
    Code: FunctionCodeLocationTypeDef
    Tags: dict[str, str]
    TagsError: TagsErrorTypeDef
    Concurrency: ConcurrencyTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListFunctionsResponseTypeDef(TypedDict):
    NextMarker: str
    Functions: list[FunctionConfigurationTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class ListVersionsByFunctionResponseTypeDef(TypedDict):
    NextMarker: str
    Versions: list[FunctionConfigurationTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class GetDurableExecutionHistoryResponseTypeDef(TypedDict):
    Events: list[EventTypeDef]
    NextMarker: str
    ResponseMetadata: ResponseMetadataTypeDef


class CheckpointDurableExecutionResponseTypeDef(TypedDict):
    CheckpointToken: str
    NewExecutionState: CheckpointUpdatedExecutionStateTypeDef
    ResponseMetadata: ResponseMetadataTypeDef


class ListEventSourceMappingsResponseTypeDef(TypedDict):
    NextMarker: str
    EventSourceMappings: list[EventSourceMappingConfigurationTypeDef]
    ResponseMetadata: ResponseMetadataTypeDef


class CreateEventSourceMappingRequestTypeDef(TypedDict):
    FunctionName: str
    EventSourceArn: NotRequired[str]
    Enabled: NotRequired[bool]
    BatchSize: NotRequired[int]
    FilterCriteria: NotRequired[FilterCriteriaUnionTypeDef]
    KMSKeyArn: NotRequired[str]
    MetricsConfig: NotRequired[EventSourceMappingMetricsConfigUnionTypeDef]
    LoggingConfig: NotRequired[EventSourceMappingLoggingConfigTypeDef]
    ScalingConfig: NotRequired[ScalingConfigTypeDef]
    MaximumBatchingWindowInSeconds: NotRequired[int]
    ParallelizationFactor: NotRequired[int]
    StartingPosition: NotRequired[EventSourcePositionType]
    StartingPositionTimestamp: NotRequired[TimestampTypeDef]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]
    MaximumRecordAgeInSeconds: NotRequired[int]
    BisectBatchOnFunctionError: NotRequired[bool]
    MaximumRetryAttempts: NotRequired[int]
    Tags: NotRequired[Mapping[str, str]]
    TumblingWindowInSeconds: NotRequired[int]
    Topics: NotRequired[Sequence[str]]
    Queues: NotRequired[Sequence[str]]
    SourceAccessConfigurations: NotRequired[Sequence[SourceAccessConfigurationTypeDef]]
    SelfManagedEventSource: NotRequired[SelfManagedEventSourceUnionTypeDef]
    FunctionResponseTypes: NotRequired[Sequence[Literal["ReportBatchItemFailures"]]]
    AmazonManagedKafkaEventSourceConfig: NotRequired[
        AmazonManagedKafkaEventSourceConfigUnionTypeDef
    ]
    SelfManagedKafkaEventSourceConfig: NotRequired[SelfManagedKafkaEventSourceConfigUnionTypeDef]
    DocumentDBEventSourceConfig: NotRequired[DocumentDBEventSourceConfigTypeDef]
    ProvisionedPollerConfig: NotRequired[ProvisionedPollerConfigTypeDef]


class UpdateEventSourceMappingRequestTypeDef(TypedDict):
    UUID: str
    FunctionName: NotRequired[str]
    Enabled: NotRequired[bool]
    BatchSize: NotRequired[int]
    FilterCriteria: NotRequired[FilterCriteriaUnionTypeDef]
    KMSKeyArn: NotRequired[str]
    MetricsConfig: NotRequired[EventSourceMappingMetricsConfigUnionTypeDef]
    LoggingConfig: NotRequired[EventSourceMappingLoggingConfigTypeDef]
    ScalingConfig: NotRequired[ScalingConfigTypeDef]
    MaximumBatchingWindowInSeconds: NotRequired[int]
    ParallelizationFactor: NotRequired[int]
    DestinationConfig: NotRequired[DestinationConfigTypeDef]
    MaximumRecordAgeInSeconds: NotRequired[int]
    BisectBatchOnFunctionError: NotRequired[bool]
    MaximumRetryAttempts: NotRequired[int]
    TumblingWindowInSeconds: NotRequired[int]
    SourceAccessConfigurations: NotRequired[Sequence[SourceAccessConfigurationTypeDef]]
    FunctionResponseTypes: NotRequired[Sequence[Literal["ReportBatchItemFailures"]]]
    AmazonManagedKafkaEventSourceConfig: NotRequired[
        AmazonManagedKafkaEventSourceConfigUnionTypeDef
    ]
    SelfManagedKafkaEventSourceConfig: NotRequired[SelfManagedKafkaEventSourceConfigUnionTypeDef]
    DocumentDBEventSourceConfig: NotRequired[DocumentDBEventSourceConfigTypeDef]
    ProvisionedPollerConfig: NotRequired[ProvisionedPollerConfigTypeDef]
