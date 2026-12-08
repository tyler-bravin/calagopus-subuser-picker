use shared::{
    State,
    extensions::{Extension, ExtensionRouteBuilder},
};

mod users;

#[derive(Default)]
pub struct ExtensionStruct;

#[async_trait::async_trait]
impl Extension for ExtensionStruct {
    async fn initialize_router(
        &mut self,
        state: State,
        builder: ExtensionRouteBuilder,
    ) -> ExtensionRouteBuilder {
        // Served at /api/client/servers/{server}/extensions/dev.tylerbravin.subuserpicker/users
        builder.add_client_server_api_router(|router| {
            router.nest(
                "/extensions/dev.tylerbravin.subuserpicker",
                users::router(&state),
            )
        })
    }
}
